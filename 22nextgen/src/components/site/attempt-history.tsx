import Link from "next/link";
import type { AthleteResultView } from "@/lib/data/public";
import { formatEventDate, formatMeasurement } from "@/lib/format";
import { isBetter } from "@/lib/leaderboard";

export function AttemptHistory({ results }: { results: AthleteResultView[] }) {
  const test = results[0].test;
  const sessions = new Map<string, AthleteResultView[]>();
  for (const row of results) {
    const key = JSON.stringify([row.event?.id ?? row.id, row.tested_on ?? row.event?.event_date, row.protocol]);
    const attempts = sessions.get(key) ?? [];
    attempts.push(row);
    sessions.set(key, attempts);
  }
  return (
    <section className="card-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-white/10 bg-blue-400/5 px-4 py-3">
        <h3 className="font-display text-2xl font-bold uppercase">{test.name}</h3>
        <span className="text-sm text-slate-300">{test.direction === "lower_is_better" ? "Lower" : "Higher"} is better</span>
      </div>
      <div className="divide-y divide-white/10">
        {[...sessions.entries()].map(([key, attempts]) => {
          attempts.sort((a, b) => a.attempt_number - b.attempt_number);
          const first = attempts[0];
          const date = first.tested_on ?? first.event?.event_date;
          const best = attempts.reduce((a,b) => isBetter(Number(b.value), Number(a.value), test.direction) ? b : a);
          return (
            <div key={key} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-[1_1_13rem]">
                {first.event && <Link className="font-semibold text-sky-200 hover:underline" href={`/events/${first.event.slug}`}>{first.event.title}</Link>}
                <p className="mt-1 text-sm capitalize text-slate-300">{date && formatEventDate(date, "short")} {date && " · "}{first.protocol.replace(/_/g, " ")}</p>
              </div>
              <dl className="grid flex-auto grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2 sm:max-w-64">
                {attempts.map(r => {
                  const highlight = attempts.length > 1 && Number(r.value) === Number(best.value);
                  return (
                    <div key={r.id} className={highlight ? "rounded-lg bg-blue-500/20 p-2 ring-1 ring-inset ring-blue-400/60" : "rounded-lg bg-black/20 p-2"}>
                      <dt className="text-xs text-slate-200">Attempt {r.attempt_number}{highlight && <span className="ml-1 font-semibold text-sky-200">Best</span>}</dt>
                      <dd className="font-display text-2xl font-bold tabular-nums">{formatMeasurement(r.value, r.unit, test.decimals)}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}
