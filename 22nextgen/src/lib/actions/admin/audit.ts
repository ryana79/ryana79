"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { assertCapability } from "@/lib/auth";
import { fail, okData, okay, type ActionResult } from "@/lib/actions/result";
import { dbError, guardError } from "./common";
import {
  AWARD_CATEGORIES,
  divisionForGrade,
  WINTER_COMBINE_DRAFT_EVENT,
  WINTER_COMBINE_SLUG,
} from "@/lib/audit/constants";
import type { AwardCategory } from "@/lib/audit/types";

const awardCategoriesTuple = AWARD_CATEGORIES.map((c) => c.value) as [AwardCategory, ...AwardCategory[]];

const awardInputSchema = z.object({
  athlete_id: z.string().uuid(),
  event_id: z.string().uuid().nullable().optional().default(null),
  award_category: z.enum(awardCategoriesTuple),
  award_label: z.string().trim().min(1, "Enter an award label.").max(160),
  division: z.string().trim().max(80).optional().default("").transform((v) => v || null),
  awarded_on: z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)),
  notes: z.string().trim().max(1000).optional().default("").transform((v) => v || null),
});

const invitationInputSchema = z
  .object({
    athlete_id: z.string().uuid(),
    invitation_status: z.enum(["pending", "invited", "confirmed", "declined", "waitlisted"]),
    availability_status: z.enum(["unconfirmed", "dec_30", "dec_31", "either", "unavailable"]),
    assigned_date: z
      .enum(["2026-12-30", "2026-12-31", ""])
      .optional()
      .default("")
      .transform((v) => v || null),
    notes: z.string().trim().max(1000).optional().default("").transform((v) => v || null),
    priority_categories: z.array(z.string()).optional().default([]),
    grade: z.number().int().nullable().optional().default(null),
  })
  .superRefine((v, ctx) => {
    if (v.assigned_date) {
      if (v.availability_status === "unconfirmed" || v.availability_status === "unavailable") {
        ctx.addIssue({
          code: "custom",
          path: ["assigned_date"],
          message: "Do not assign December 30 or December 31 until athlete availability is confirmed.",
        });
      } else if (v.availability_status === "dec_30" && v.assigned_date !== "2026-12-30") {
        ctx.addIssue({
          code: "custom",
          path: ["assigned_date"],
          message: "Athlete confirmed December 30 availability only.",
        });
      } else if (v.availability_status === "dec_31" && v.assigned_date !== "2026-12-31") {
        ctx.addIssue({
          code: "custom",
          path: ["assigned_date"],
          message: "Athlete confirmed December 31 availability only.",
        });
      }
    }
  });

/**
 * One-click helper to create the FREE Winter Combine (Dec 30–31, 2026) draft event.
 * Never invents venue, address, or Jotform URL — leaves those empty for Colin to fill in.
 */
export async function createWinterCombineDraftEvent(): Promise<ActionResult<{ id: string; alreadyExists: boolean }>> {
  try {
    const { supabase } = await assertCapability("events.manage");
    const { data: existing } = await supabase
      .from("events")
      .select("id")
      .eq("slug", WINTER_COMBINE_SLUG)
      .maybeSingle();
    if (existing) {
      return okData({ id: existing.id, alreadyExists: true });
    }
    const { data, error } = await supabase
      .from("events")
      .insert(WINTER_COMBINE_DRAFT_EVENT)
      .select("id")
      .single();
    if (error) return dbError("audit", error, "Winter Combine draft event");
    revalidatePath("/admin/events");
    revalidatePath("/admin/audit");
    return okData({ id: data.id, alreadyExists: false });
  } catch (e) {
    return guardError("audit", e);
  }
}

export async function updateWinterCombineInvitation(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, user } = await assertCapability("athletes.manage");
    const parsed = invitationInputSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid invitation update.");
    const v = parsed.data;

    const { data: winterEvent } = await supabase
      .from("events")
      .select("id")
      .eq("slug", WINTER_COMBINE_SLUG)
      .maybeSingle();

    const { error } = await supabase.from("winter_combine_invitations").upsert(
      {
        athlete_id: v.athlete_id,
        event_id: winterEvent?.id ?? null,
        priority_categories: v.priority_categories,
        schedule_division: divisionForGrade(v.grade),
        invitation_status: v.invitation_status,
        availability_status: v.availability_status,
        assigned_date: v.assigned_date,
        notes: v.notes,
        updated_by: user.id,
      },
      { onConflict: "athlete_id" },
    );
    if (error) return dbError("audit", error, "invitation");
    revalidatePath("/admin/audit");
    return okay();
  } catch (e) {
    return guardError("audit", e);
  }
}

export async function addAthleteAward(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await assertCapability("athletes.manage");
    const parsed = awardInputSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please review the award fields.");
    const v = parsed.data;
    const { data, error } = await supabase
      .from("athlete_awards")
      .insert({
        athlete_id: v.athlete_id,
        event_id: v.event_id,
        award_category: v.award_category,
        award_label: v.award_label,
        division: v.division,
        awarded_on: v.awarded_on,
        notes: v.notes,
        source: "manual",
        created_by: user.id,
      })
      .select("id")
      .single();
    if (error) return dbError("audit", error, "award");
    revalidatePath(`/admin/athletes/${v.athlete_id}`);
    revalidatePath("/admin/audit");
    return okData({ id: data.id });
  } catch (e) {
    return guardError("audit", e);
  }
}

export async function deleteAthleteAward(awardId: string, athleteId: string): Promise<ActionResult> {
  try {
    const { supabase } = await assertCapability("athletes.manage");
    if (!/^[0-9a-f-]{36}$/i.test(awardId)) return fail("Invalid award ID.");
    const { error } = await supabase.from("athlete_awards").delete().eq("id", awardId);
    if (error) return dbError("audit", error, "award");
    revalidatePath(`/admin/athletes/${athleteId}`);
    revalidatePath("/admin/audit");
    return okay();
  } catch (e) {
    return guardError("audit", e);
  }
}
