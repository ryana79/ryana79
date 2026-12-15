import { MediaImage } from "./media";
import { athleteName, formatMeasurement } from "@/lib/format";
import type { AthleteRow } from "@/lib/types";
import { BadgeCheck } from "lucide-react";
import { Badge } from "./cards";
import { ShareProfile } from "./share-profile";

type Metric = { slug: string; name: string; unit: string; decimals: number; value: number };

export function PlayerCard({ athlete, metrics, rankBadge }: {
  athlete: AthleteRow;
  metrics: Metric[];
  rankBadge?: { label: string } | null;
}) {
  const name = athleteName(athlete);
  const location = athlete.town && athlete.state ? `${athlete.town}, ${athlete.state}` : athlete.region;
  return (
    <div id="player-card" className="relative isolate grid scroll-mt-24 overflow-hidden rounded-2xl border border-sky-300/25 bg-[#071528] shadow-xl md:grid-cols-[36%_1fr]">
      <div className="relative mx-auto aspect-[4/5] w-full max-w-md max-md:max-h-[max(44svh,min(100vw-2.5rem,28rem))] self-center overflow-hidden">
        <MediaImage path={athlete.profile_image_path} alt={name} sizes="(min-width: 768px) 440px, 100vw" priority className="object-top" />
        <div className="absolute inset-0 bg-linear-to-t from-[#071528] via-transparent to-transparent md:bg-linear-to-l md:from-[#071528] md:via-transparent" aria-hidden />
        {rankBadge && <span className="absolute left-3 top-3 rounded-md bg-sky-300 px-3 py-1 font-display text-lg font-bold text-[#031225]">{rankBadge.label}</span>}
      </div>
      <div className="relative -mt-20 min-w-0 self-center px-4 pb-5 [overflow-wrap:anywhere] sm:px-6 md:mt-0 md:py-7 lg:px-10">
        <div className="flex flex-wrap items-center gap-2">
          {athlete.primary_position && <Badge className="bg-[#062349]">{athlete.primary_position}</Badge>}
          {athlete.graduation_year && <Badge tone="neutral" className="bg-[#0a192d]">Class of {athlete.graduation_year}</Badge>}
        </div>
        <h1 className="display-xl mt-3 text-[clamp(2.4rem,6vw,5.5rem)] italic">{name}</h1>
        <p className="mt-3 text-sm text-slate-200 sm:text-base">{[athlete.team, location].filter(Boolean).join(" · ")}</p>
        {metrics.length > 0 && (
          <div className="mt-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold uppercase tracking-wide text-sky-200"><BadgeCheck className="size-5" />Verified personal bests</h2>
            <dl className="best-marks mt-2 grid grid-cols-2 gap-2 xl:grid-cols-4">
              {metrics.map(m => (
                <div key={m.slug} className="rounded-xl border border-sky-300/15 bg-blue-400/10 p-3">
                  <dt className="text-xs text-sky-100 sm:text-sm">{m.name}</dt>
                  <dd className="font-display text-3xl font-bold tabular-nums lg:text-4xl">{formatMeasurement(m.value, m.unit, m.decimals)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <ShareProfile card />
          {metrics.length > 0 && <a className="inline-flex min-h-11 items-center text-sm font-semibold text-sky-200 hover:underline" href="#combine">See all attempts ↓</a>}
        </div>
      </div>
    </div>
  );
}
