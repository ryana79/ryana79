"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { MediaImage } from "./media";
import { formatHeight, formatMeasurement } from "@/lib/format";

export type RosterMetric = { slug: string; value: number; unit: string; decimals: number };

export type RosterCard = {
  id: string;
  slug: string;
  name: string;
  position: string | null;
  grade: number | null;
  team: string | null;
  image: string | null;
  metrics: RosterMetric[];
};

type DivisionFilter = "all" | "older" | "younger";

const DIVISIONS: { id: DivisionFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "older", label: "Grades 7–9" },
  { id: "younger", label: "Grades 3–6" },
];

const STATS = [
  { slug: "forty_yard_dash", label: "40" },
  { slug: "shuttle_5_10_5", label: "5-10-5" },
  { slug: "vertical_jump", label: "Vert" },
  { slug: "broad_jump", label: "Broad" },
] as const;

function statText(metric: RosterMetric | undefined): string {
  if (!metric) return "—";
  if (metric.slug === "broad_jump") return formatHeight(metric.value) ?? "—";
  return formatMeasurement(metric.value, metric.unit, metric.decimals);
}

function matchesDivision(grade: number | null, division: DivisionFilter): boolean {
  if (division === "all") return true;
  if (grade === null) return false;
  return division === "older" ? grade >= 7 : grade <= 6;
}

export function TurkeyBowlRoster({ cards }: { cards: RosterCard[] }) {
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState<DivisionFilter>("all");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => {
    return cards.filter((card) => {
      if (!matchesDivision(card.grade, division)) return false;
      if (!needle) return true;
      const gradeText = card.grade ? `grade ${card.grade} ${card.grade}th` : "";
      return `${card.name} ${card.position ?? ""} ${card.team ?? ""} ${gradeText}`.toLowerCase().includes(needle);
    });
  }, [cards, division, needle]);

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-5 border-b border-white/10 bg-[#080808]/95 px-5 py-3 backdrop-blur-xl sm:-mx-8 sm:px-8">
        <label htmlFor="player-search" className="sr-only">Find a player by name, team, grade, or position</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
          <input
            id="player-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, team, grade, or position"
            className="field h-12 pl-10 text-base"
            autoComplete="off"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by division">
            {DIVISIONS.map((item) => {
              const active = division === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDivision(item.id)}
                  aria-pressed={active}
                  className={
                    active
                      ? "rounded-full bg-brand px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.12em] text-white"
                      : "rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.12em] text-white/70 hover:border-white/30 hover:text-white"
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-white/50">{shown.length === cards.length ? `${cards.length} players` : `${shown.length} of ${cards.length} players`}</p>
        </div>
      </div>

      {shown.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((card) => {
            const bySlug = new Map(card.metrics.map((metric) => [metric.slug, metric]));
            const detail = [card.position, card.grade ? `Grade ${card.grade}` : null, card.team].filter(Boolean).join(" · ");
            return (
              <li key={card.id}>
                <Link href={`/athletes/${card.slug}`} className="card-surface card-hover flex gap-3 p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                  <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-lg bg-[#0c121c] sm:w-28">
                    <MediaImage path={card.image} alt="" sizes="112px" className="object-cover object-top" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="font-display text-2xl font-extrabold uppercase leading-none">{card.name}</h3>
                    <p className="mt-1 truncate text-sm text-white/55">{detail || "22 NEXT GEN"}</p>
                    <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1 pt-3">
                      {STATS.map((stat) => (
                        <div key={stat.slug} className="min-w-0">
                          <dt className="text-[10px] uppercase tracking-wider text-white/40">{stat.label}</dt>
                          <dd className="truncate font-display text-sm font-bold leading-tight">{statText(bySlug.get(stat.slug))}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-white/60">
          {needle ? `No players match “${query.trim()}”.` : "No players in this division."}
        </p>
      )}
    </div>
  );
}
