import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX2 } from "lucide-react";
import { EventCard } from "@/components/site/cards";
import { CalendarEventCard } from "@/components/site/event-calendar";
import { EmptyState, PageHero, Section } from "@/components/site/section";
import { listEvents } from "@/lib/data/public";
import { mergeTurkeyBowl } from "@/lib/events/turkey-bowl";
import { mergeNjLovesBall, NJ_LOVES_BALL_COPY, NJ_LOVES_BALL_SLUG } from "@/lib/events/nj-loves-ball";
import { calendarEvent, isCalendar2027, mergeCalendarEvents } from "@/lib/events/calendar-2027";
import { EVENT_TYPES, REGIONS } from "@/lib/site";
import { Filters } from "@/components/site/family";
import { ICED_OUT } from "@/lib/events/iced-out";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Youth Football Combines, Showcases & Camps in New Jersey",
  description: "Browse upcoming 22 NEXT GEN youth football combines, showcases and development camps. Find dates, locations, eligible grades and registration.",
  alternates: { canonical: "/events" },
};

type SP = Promise<{ type?: string; region?: string; when?: string }>;

export default async function EventsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const type = EVENT_TYPES.some((t) => t.value === sp.type) ? sp.type : undefined;
  const region = REGIONS.includes(sp.region as (typeof REGIONS)[number]) ? sp.region : undefined;
  const past = sp.when === "past";
  const events = mergeCalendarEvents(
    mergeNjLovesBall(mergeTurkeyBowl(await listEvents({ type, region, past }), { type, region, past }), { type, region, past }),
    { type, region, past },
  );

  const href = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { type, region, when: past ? "past" : undefined, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && q.set(k, v));
    const s = q.toString();
    return s ? `/events?${s}` : "/events";
  };
  const chip = (active: boolean) =>
    cn("rounded-full border px-4 py-1.5 font-display text-sm font-semibold uppercase tracking-[0.12em] transition", active ? "border-brand bg-brand text-white" : "border-white/15 text-white/70 hover:border-white/40 hover:text-white");

  return (
    <>
      <PageHero eyebrow="Compete" title={past ? "Past events" : "Upcoming events"} />
      <Section className="!pt-5">
        <div className="mb-5 flex flex-col gap-3">
          <nav aria-label="Event timing" className="flex gap-2">
            <Link href={href({ when: undefined })} className={chip(!past)} aria-current={!past ? "page" : undefined}>Upcoming</Link>
            <Link href={href({ when: "past" })} className={chip(past)} aria-current={past ? "page" : undefined}>Past</Link>
          </nav>
          <form method="get">
            {past && <input type="hidden" name="when" value="past" />}
            <Filters reset={past ? "/events?when=past" : "/events"} active={!!(region || type)}>
              <label>Event type<select className="field mt-1" name="type" defaultValue={type ?? ""}>
                <option value="">All types</option>
                {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select></label>
              <label>Region<select className="field mt-1" name="region" defaultValue={region ?? ""}>
                <option value="">All regions</option>
                {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select></label>
            </Filters>
          </form>
          {!past && !type && !region && (
            <div className="grid gap-3">
              <Link href={`/events/${NJ_LOVES_BALL_SLUG}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/30 bg-rose-950/40 p-4 hover:border-rose-300">
                <div>
                  <strong className="font-display text-2xl uppercase">{NJ_LOVES_BALL_COPY.brand}</strong>
                  <p className="mt-1 text-sm text-white/80">{NJ_LOVES_BALL_COPY.dateLabel} · {NJ_LOVES_BALL_COPY.locationLabel} · {NJ_LOVES_BALL_COPY.gradesLabel}</p>
                </div>
                <span className="font-semibold text-rose-300">Registration &amp; pricing →</span>
              </Link>
              <Link href="/#iced-out-schedule" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-300/25 bg-blue-950/50 p-4 hover:border-sky-300">
                <div><strong className="font-display text-2xl uppercase">ICED OUT · Football training</strong>
                  <p className="mt-1 text-sm text-white/80">{ICED_OUT.dates} · {ICED_OUT.location} · Grades 2–12</p></div>
                <span className="font-semibold text-sky-300">Schedule &amp; pricing →</span>
              </Link>
            </div>
          )}
        </div>
        {events.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => {
            const calendar = calendarEvent(e.slug);
            return isCalendar2027(e.slug) && calendar ? <CalendarEventCard key={e.id} event={calendar} /> : <EventCard key={e.id} event={e} past={past} />;
          })}</div>
        ) : (
          <EmptyState
            icon={<CalendarX2 className="size-6" />}
            title={past ? "No past events to show" : "No events match right now"}
            description={past ? "Completed events will be listed here." : "No upcoming events are scheduled with these filters. Check back soon, new dates are announced here first."}
            action={<Link className="text-sky-300 underline" href="/events">See upcoming events</Link>}
          />
        )}
      </Section>
    </>
  );
}
