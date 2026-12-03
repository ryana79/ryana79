"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, X } from "lucide-react";
import { MediaImage } from "./media";
import { formatHeight, formatMeasurement } from "@/lib/format";

export type RosterMetric = { slug: string; value: number; unit: string; decimals: number };

export type RosterCard = {
  id: string;
  slug: string;
  name: string;
  town: string | null;
  grade: number | null;
  image: string | null;
  metrics: RosterMetric[];
};

type DivisionFilter = "all" | "older" | "younger" | "stats";

const FILTERS: { id: DivisionFilter; label: string; shortLabel: string }[] = [
  { id: "all", label: "All", shortLabel: "All" },
  { id: "older", label: "Grades 7–9", shortLabel: "7–9" },
  { id: "younger", label: "Grades 3–6", shortLabel: "3–6" },
  { id: "stats", label: "With stats", shortLabel: "Stats" },
];

const STATS = [
  { slug: "forty_yard_dash", label: "40 YD" },
  { slug: "shuttle_5_10_5", label: "5-10-5" },
  { slug: "vertical_jump", label: "Vert" },
  { slug: "broad_jump", label: "Broad" },
] as const;

function statText(metric: RosterMetric | undefined): string {
  if (!metric) return "—";
  if (metric.slug === "broad_jump") return formatHeight(metric.value) ?? "—";
  return formatMeasurement(metric.value, metric.unit, metric.decimals);
}

function matchesFilter(card: RosterCard, filter: DivisionFilter): boolean {
  if (filter === "all") return true;
  if (filter === "stats") return card.metrics.length > 0;
  if (card.grade === null) return false;
  return filter === "older" ? card.grade >= 7 : card.grade <= 6;
}

export function TurkeyBowlRoster({ cards }: { cards: RosterCard[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DivisionFilter>("all");
  const needle = query.trim().toLowerCase();

  const shown = useMemo(() => {
    return cards.filter((card) => {
      if (!matchesFilter(card, filter)) return false;
      if (!needle) return true;
      return `${card.name} ${card.town ?? ""}`.toLowerCase().includes(needle);
    });
  }, [cards, filter, needle]);

  const activeFilters = filter !== "all" || needle.length > 0;

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-5 border-b border-white/10 bg-[#080808]/95 px-5 py-3 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:top-[4.5rem]">
        <label htmlFor="player-search" className="sr-only">Find a player by name or town</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/40" />
          <input
            id="player-search"
            type="text"
            inputMode="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or town"
            className="field h-11 rounded-lg pl-10 pr-10 text-base sm:h-12"
            autoComplete="off"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-white/55 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter players">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  aria-pressed={active}
                  className={
                    active
                      ? "min-h-8 rounded-full bg-brand px-2.5 py-1 font-display text-xs font-bold uppercase tracking-[0.12em] text-white shadow-[0_6px_20px_-8px_rgba(20,125,255,0.9)] sm:px-3"
                      : "min-h-8 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 font-display text-xs font-bold uppercase tracking-[0.12em] text-white/70 transition hover:border-white/30 hover:text-white sm:px-3"
                  }
                >
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>
          <p className="shrink-0 text-xs font-medium text-white/50 sm:text-sm" aria-live="polite">
            {shown.length === cards.length ? `${cards.length} players` : `${shown.length} / ${cards.length}`}
          </p>
        </div>
      </div>

      {shown.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((card) => {
            const bySlug = new Map(card.metrics.map((metric) => [metric.slug, metric]));
            const hasMetrics = card.metrics.length > 0;

            return (
              <li key={card.id}>
                <Link
                  href={`/athletes/${card.slug}`}
                  className="card-surface card-hover group flex h-full gap-3.5 p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <div className="relative aspect-[4/5] w-[5.75rem] shrink-0 overflow-hidden rounded-lg bg-[#0c121c] ring-1 ring-white/10 sm:w-28">
                    <MediaImage path={card.image} alt="" sizes="112px" className="object-cover object-top transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 font-display text-xl font-extrabold uppercase leading-[1.02] tracking-wide text-white sm:text-2xl">
                        {card.name}
                      </h3>
                      <ChevronRight className="mt-0.5 size-4 shrink-0 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </div>
                    {card.town ? <p className="mt-1 truncate text-xs text-white/65 sm:text-sm">{card.town}</p> : null}

                    {hasMetrics ? (
                      <dl className="mt-auto grid grid-cols-2 gap-1.5 pt-2.5">
                        {STATS.map((stat) => (
                          <div key={stat.slug} className="min-w-0 rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-1">
                            <dt className="text-[9px] font-medium uppercase tracking-wider text-white/45">{stat.label}</dt>
                            <dd className="truncate font-display text-sm font-bold leading-tight text-white">{statText(bySlug.get(stat.slug))}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <div className="mt-auto pt-3">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-brand/90">View player card</p>
                      </div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-white/15 px-4 py-8 text-center">
          <p className="text-white/65">{needle ? `No players match “${query.trim()}”.` : "No players match that filter."}</p>
          {activeFilters ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="mt-3 text-sm font-semibold text-brand underline underline-offset-4 hover:text-[#6db0ff]"
            >
              Show all {cards.length} players
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
