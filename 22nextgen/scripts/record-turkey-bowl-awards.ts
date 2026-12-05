/**
 * Idempotent Turkey Bowl award recorder (service role).
 *
 * Usage (from 22nextgen/):
 *   # Dry-run (default): match names + show planned inserts, write nothing
 *   npx tsx --env-file-if-exists=.env.local scripts/record-turkey-bowl-awards.ts
 *
 *   # Apply to the project in NEXT_PUBLIC_SUPABASE_URL
 *   APPLY=1 npx tsx --env-file-if-exists=.env.local scripts/record-turkey-bowl-awards.ts
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
 * Never invents combine times. Only upserts structured athlete_awards rows.
 */
import { createClient } from "@supabase/supabase-js";

const TURKEY_BOWL_SLUG = "turkey-bowl";
const AWARDED_ON = "2026-11-28";

type AwardPlan = {
  colinName: string;
  award_category:
    | "overall_mvp"
    | "offensive_mvp"
    | "defensive_mvp"
    | "youth_division_mvp"
    | "older_division_mvp"
    | "all_star"
    | "coach_standout"
    | "other";
  award_label: string;
  division: string | null;
};

/** Exact Colin labels → structured categories (Winter Combine audit migration). */
const PLANS: AwardPlan[] = [
  { colinName: "Miles Block", award_category: "overall_mvp", award_label: "Overall MVP", division: null },
  { colinName: "Jai Graham", award_category: "offensive_mvp", award_label: "Offensive Older MVP", division: "Older" },
  { colinName: "Ben Reyes", award_category: "defensive_mvp", award_label: "Older Defensive MVP", division: "Older" },
  { colinName: "Jabari Aultman", award_category: "youth_division_mvp", award_label: "Youth Division MVP", division: "Youth" },
  { colinName: "James Fletcher", award_category: "defensive_mvp", award_label: "Younger Defensive MVP", division: "Younger" },
  { colinName: "CJ Castronuova", award_category: "coach_standout", award_label: "Coach-Nominated Standout", division: null },
];

function norm(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreCandidate(
  planName: string,
  athlete: { first_name: string; last_name: string; display_name: string | null },
  notes: string | null,
): number {
  const parts = planName.trim().split(/\s+/);
  const first = norm(parts[0] ?? "");
  const last = norm(parts[parts.length - 1] ?? "");
  const fn = norm(athlete.first_name);
  const ln = norm(athlete.last_name);
  const full = `${fn} ${ln}`.trim();
  const target = norm(planName);
  let score = 0;
  if (full === target) score += 100;
  if (ln === last || ln.includes(last) || last.includes(ln)) score += 50;
  if (fn === first || fn.startsWith(first) || first.startsWith(fn)) score += 40;
  // CJ / Chris — Instagram / notes often carry the initials
  if (first === "cj") {
    if (fn === "cj" || fn === "chris" || fn === "christopher" || fn.startsWith("c")) score += 25;
    if (notes && /cj\d*castro|cj\b/i.test(notes)) score += 40;
  }
  // Jai / Jaiel
  if (first === "jai" && (fn.startsWith("jai") || fn === "jaiel")) score += 25;
  if (notes && first && new RegExp(`\\b${first}\\b`, "i").test(notes)) score += 10;
  return score;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const apply = process.env.APPLY === "1";
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, title, slug, event_date")
    .eq("slug", TURKEY_BOWL_SLUG)
    .maybeSingle();
  if (eventError) throw new Error(eventError.message);
  if (!event) throw new Error(`Event slug '${TURKEY_BOWL_SLUG}' not found.`);

  const { data: athletes, error: athletesError } = await supabase
    .from("athletes")
    .select("id, first_name, last_name, display_name, current_grade, athlete_private(internal_notes)")
    .is("archived_at", null);
  if (athletesError) throw new Error(athletesError.message);

  const { data: existing, error: existingError } = await supabase
    .from("athlete_awards")
    .select("id, athlete_id, award_category, award_label, event_id");
  if (existingError) throw new Error(existingError.message);

  console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);
  console.log(`Event: ${event.title} (${event.id})`);
  console.log(`Athletes loaded: ${athletes?.length ?? 0}`);

  const inserts: Record<string, unknown>[] = [];
  for (const plan of PLANS) {
    const ranked = (athletes ?? [])
      .map((a) => {
        const priv = Array.isArray(a.athlete_private) ? a.athlete_private[0] : a.athlete_private;
        const notes = (priv as { internal_notes?: string | null } | null)?.internal_notes ?? null;
        return { athlete: a, score: scoreCandidate(plan.colinName, a, notes), notes };
      })
      .filter((x) => x.score >= 70)
      .sort((a, b) => b.score - a.score);

    if (!ranked.length) {
      console.log(`NO MATCH (skipped): ${plan.colinName} → ${plan.award_label}`);
      continue;
    }

    const best = ranked[0]!;
    const already = (existing ?? []).find(
      (e) =>
        e.athlete_id === best.athlete.id &&
        e.award_category === plan.award_category &&
        e.award_label.trim().toLowerCase() === plan.award_label.trim().toLowerCase() &&
        (e.event_id ?? null) === event.id,
    );
    console.log(
      `${already ? "EXISTS" : "NEW"}  ${plan.colinName} → ${best.athlete.first_name} ${best.athlete.last_name} ` +
        `(score=${best.score}, grade=${best.athlete.current_grade}) [${plan.award_category}] ${plan.award_label}`,
    );
    if (already) continue;

    inserts.push({
      athlete_id: best.athlete.id,
      event_id: event.id,
      award_category: plan.award_category,
      award_label: plan.award_label,
      division: plan.division,
      awarded_on: AWARDED_ON,
      notes: `Recorded from Colin Turkey Bowl award list. Colin name '${plan.colinName}' matched to ${best.athlete.first_name} ${best.athlete.last_name}.`,
      source: "manual",
    });
  }

  if (!inserts.length) {
    console.log("Nothing to insert.");
    return;
  }
  if (!apply) {
    console.log(`Dry-run would insert ${inserts.length} award(s). Re-run with APPLY=1 to write.`);
    return;
  }

  const { data, error } = await supabase.from("athlete_awards").insert(inserts).select("id, award_label, athlete_id");
  if (error) throw new Error(error.message);
  console.log(`Inserted ${data?.length ?? 0} award(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
