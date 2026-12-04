"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AWARD_CATEGORIES, AWARD_CATEGORY_LABELS } from "@/lib/audit/constants";
import type { AwardCategory } from "@/lib/audit/types";
import { addAthleteAward, deleteAthleteAward } from "@/lib/actions/admin/audit";
import { adminBtn } from "./ui";

export type AwardRecord = {
  id: string;
  award_category: AwardCategory;
  award_label: string;
  division: string | null;
  awarded_on: string | null;
  events: { title: string } | null;
};

export function AthleteAwardsPanel({
  athleteId,
  awards,
  events,
  canManage,
}: {
  athleteId: string;
  awards: AwardRecord[];
  events: { id: string; title: string }[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [category, setCategory] = useState<AwardCategory>("overall_mvp");
  const [label, setLabel] = useState("");
  const [eventId, setEventId] = useState("");
  const [division, setDivision] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      toast.error("Enter an award title (e.g. Turkey Bowl Offensive MVP).");
      return;
    }
    start(async () => {
      const res = await addAthleteAward({
        athlete_id: athleteId,
        event_id: eventId || null,
        award_category: category,
        award_label: label.trim(),
        division: division.trim(),
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Award recorded");
      setLabel("");
      setDivision("");
      router.refresh();
    });
  };

  const handleDelete = (id: string) =>
    start(async () => {
      const res = await deleteAthleteAward(id, athleteId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Award removed");
      router.refresh();
    });

  return (
    <div className="space-y-4">
      {awards.length ? (
        <ul className="divide-y divide-white/[0.06] text-sm">
          {awards.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-2">
              <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                {AWARD_CATEGORY_LABELS[a.award_category] ?? a.award_category}
              </span>
              <span className="font-medium">{a.award_label}</span>
              {a.division ? <span className="text-xs text-white/50">{a.division}</span> : null}
              {a.events?.title ? <span className="text-xs text-white/45">· {a.events.title}</span> : null}
              {canManage ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleDelete(a.id)}
                  aria-label={`Remove ${a.award_label}`}
                  className="ml-auto inline-flex items-center gap-1 rounded border border-white/10 px-2 py-1 text-xs text-white/60 hover:border-red-500/40 hover:text-red-300"
                >
                  <Trash2 className="size-3.5" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-white/50">No structured MVP / standout awards recorded yet.</p>
      )}

      {canManage ? (
        <form onSubmit={handleAdd} className="grid gap-3 border-t border-white/[0.06] pt-4 md:grid-cols-4">
          <select
            aria-label="Award category"
            value={category}
            onChange={(e) => setCategory(e.target.value as AwardCategory)}
            className="field"
          >
            {AWARD_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            aria-label="Award label"
            placeholder="e.g. Turkey Bowl Offensive MVP"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="field"
            maxLength={160}
          />
          <input
            aria-label="Division"
            placeholder="Division (e.g. Youth Division)"
            value={division}
            onChange={(e) => setDivision(e.target.value)}
            className="field"
            maxLength={80}
          />
          <div className="flex gap-2">
            <select
              aria-label="Event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="field min-w-0 flex-1"
            >
              <option value="">Any / No event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <button type="submit" disabled={pending} className={adminBtn.primary}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Add
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
