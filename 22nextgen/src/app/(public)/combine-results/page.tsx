import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Medal } from "lucide-react";
import { EmptyState, PageHero, Section } from "@/components/site/section";
import { Filters, NameSearch } from "@/components/site/family";
import { getEventOptions, getLeaderboard, getTestTypes } from "@/lib/data/public";
import { formatEventDate, formatMeasurement } from "@/lib/format";
import { POSITIONS, REGIONS } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Football Combine Results & Leaderboards",
  description: "Verified youth football combine results: 40-yard dash, 10-yard split, 5-10-5 shuttle, vertical jump and broad jump leaderboards from 22 NEXT GEN events.",
  alternates: { canonical: "/combine-results" },
};

type SP = Promise<{ q?: string; test?: string; event?: string; year?: string; grade?: string; position?: string; region?: string; protocol?: string }>;
const UUID = /^[0-9a-f-]{36}$/i;

export default async function CombineResultsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [tests, events] = await Promise.all([getTestTypes(), getEventOptions()]);
  const active = tests.find((t) => t.slug === sp.test) ?? tests[0];
  const filters = {
    q: typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "",
    eventId: sp.event && UUID.test(sp.event) ? sp.event : undefined,
    year: sp.year && /^\d{4}$/.test(sp.year) ? Number(sp.year) : undefined,
    grade: sp.grade && /^\d{1,2}$/.test(sp.grade) ? Number(sp.grade) : undefined,
    position: POSITIONS.includes(sp.position as (typeof POSITIONS)[number]) ? sp.position : undefined,
    region: REGIONS.includes(sp.region as (typeof REGIONS)[number]) ? sp.region : undefined,
    protocol: sp.protocol,
  };
  const board = active ? await getLeaderboard(active.slug, filters, 100) : null;
  const tabHref = (slug: string) => {
    const q = new URLSearchParams({ test: slug });
    Object.entries({ q: filters.q, event: sp.event, year: sp.year, grade: sp.grade, position: filters.position, region: filters.region }).forEach(([k, v]) => v && q.set(k, v));
    return `/combine-results?${q.toString()}`;
  };
  const years = [...new Set(Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i))];

  return (
    <>
      <PageHero eyebrow="Develop" title="Combine Results" description="Search by athlete name to see their best verified result for a test." />
      <Section className="!pt-5">
        {!active ? (
          <EmptyState icon={<Medal className="size-6" />} title="Leaderboards are not available right now" description="Test categories could not be loaded. Please try again shortly." />
        ) : (
          <>
            <form method="get" className="mb-6 grid gap-3" role="search" aria-label="Search results">
              <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <label><span className="sr-only">Test category</span>
                  <select name="test" className="field h-12 text-base" defaultValue={active.slug}>
                    {tests.map(t => <option key={t.id} value={t.slug}>{t.name}</option>)}
                  </select>
                </label>
                <NameSearch value={filters.q} results />
              </div>
              {board?.protocol && <input type="hidden" name="protocol" value={board.protocol} />}
              <Filters reset={`/combine-results?test=${active.slug}`} active={!!(filters.eventId || filters.year || filters.grade || filters.position || filters.region)}>
              <label><span className="sr-only">Event</span><select name="event" defaultValue={filters.eventId ?? ""} className="field"><option value="">All events</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title}{e.event_date ? ` (${formatEventDate(e.event_date, "short")})` : ""}</option>)}</select></label>
              <label><span className="sr-only">Graduation year</span><select name="year" defaultValue={filters.year ?? ""} className="field"><option value="">All classes</option>{years.map((y) => <option key={y} value={y}>Class of {y}</option>)}</select></label>
              <label><span className="sr-only">Grade</span><select name="grade" defaultValue={filters.grade ?? ""} className="field"><option value="">All grades</option>{Array.from({ length: 11 }, (_, i) => i + 2).map((g) => <option key={g} value={g}>Grade {g}</option>)}</select></label>
              <label><span className="sr-only">Position</span><select name="position" defaultValue={filters.position ?? ""} className="field"><option value="">All positions</option>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></label>
              <label><span className="sr-only">Region</span><select name="region" defaultValue={filters.region ?? ""} className="field"><option value="">All regions</option>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select></label>
              </Filters>
            </form>

            {(filters.q || filters.eventId) && <p className="mb-5 text-sm text-white/80">
              {events.find(e => e.id === filters.eventId)?.title} {filters.q && <>Results for “{filters.q}”</>}{" "}
              <Link className="text-sky-300 underline" href={`/combine-results?test=${active.slug}`}>Clear search</Link>
            </p>}
            {board && board.protocols.length > 1 ? (
              <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-white/50">Protocol (results are never mixed):</span>
                {board.protocols.map((p) => (
                  <Link key={p} href={`${tabHref(active.slug)}&protocol=${encodeURIComponent(p)}`} className={cn("rounded-full border px-3 py-1 capitalize", p === board.protocol ? "border-brand bg-brand/20 text-white" : "border-white/15 text-white/60")}>{p.replace(/_/g, " ")}</Link>
                ))}
              </div>
            ) : null}

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-3xl font-extrabold uppercase">{active.name}</h2>
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-emerald-300/80"><BadgeCheck className="size-4" /> Verified only · {active.direction === "lower_is_better" ? "lower is better" : "higher is better"}</p>
            </div>
            {active.protocol_note ? <p className="mb-4 text-sm text-white/50">{active.protocol_note}</p> : null}

            {board && board.entries.length ? (
              <>
              <ul aria-label={active.name} className="grid gap-3 md:hidden">
                {board.entries.map(e => (
                  <li key={e.resultId} className="card-surface p-4">
                    <div className="flex items-center gap-3">
                      <span className="font-display text-xl font-bold text-sky-300">#{e.rank}</span>
                      <Link className="flex min-h-11 min-w-0 flex-1 items-center font-semibold [overflow-wrap:anywhere]" href={`/athletes/${e.athleteSlug}`}>{e.athleteName}</Link>
                      <strong className="font-display text-2xl">{formatMeasurement(e.value,active.unit,active.decimals)}</strong>
                    </div>
                    <p className="text-sm text-white/70">{[e.position,e.gradYear && `Class of ${e.gradYear}`,e.team].filter(Boolean).join(" · ")}</p>
                    {e.eventSlug ? <Link className="inline-flex min-h-11 items-center text-sm text-sky-300" href={`/events/${e.eventSlug}`}>{e.eventTitle}</Link> : e.eventTitle}
                  </li>
                ))}
              </ul>
              <div className="card-surface hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-sm">
                  <caption className="sr-only">{active.name} leaderboard</caption>
                  <thead className="border-b border-white/[0.08] text-left text-xs uppercase tracking-wider text-white/40">
                    <tr><th scope="col" className="w-16 px-4 py-3">Rank</th><th scope="col" className="px-4 py-3">Athlete</th><th scope="col" className="px-4 py-3">Class</th><th scope="col" className="px-4 py-3">Pos</th><th scope="col" className="px-4 py-3">Team</th><th scope="col" className="px-4 py-3">Event</th><th scope="col" className="px-4 py-3 text-right">Result</th></tr>
                  </thead>
                  <tbody>
                    {board.entries.map((e) => (
                      <tr key={e.resultId} className="border-b border-white/[0.04] transition hover:bg-white/[0.03]">
                        <td className="px-4 py-3 font-display text-2xl font-bold text-brand">{e.rank}</td>
                        <td className="px-4 py-3 font-medium"><Link href={`/athletes/${e.athleteSlug}`} className="hover:text-brand">{e.athleteName}</Link></td>
                        <td className="px-4 py-3 text-white/60">{e.gradYear ?? "—"}</td>
                        <td className="px-4 py-3 text-white/60">{e.position ?? "—"}</td>
                        <td className="px-4 py-3 text-white/60">{e.team ?? "—"}</td>
                        <td className="px-4 py-3 text-white/60">{e.eventSlug ? <Link href={`/events/${e.eventSlug}`} className="hover:text-brand">{e.eventTitle}</Link> : e.eventTitle}</td>
                        <td className="px-4 py-3 text-right font-display text-2xl font-bold">{formatMeasurement(e.value, active.unit, active.decimals)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            ) : (
              <EmptyState icon={<Medal className="size-6" />} title="No verified results match" description="Results appear here only after staff verify them. Try removing a filter, or check back after the next event." />
            )}
            <p className="mt-6 max-w-3xl text-xs text-white/40">Combine results are measured performance data from specific events and conditions. They are not scouting evaluations or predictions of future performance. Leaderboards show only athletes with approved public profiles.</p>
          </>
        )}
      </Section>
    </>
  );
}
