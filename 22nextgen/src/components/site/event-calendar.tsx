import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { CALENDAR_2027, FEATURED_2027, type CalendarEvent } from "@/lib/events/calendar-2027";
import { Section } from "./section";
import { Badge } from "./cards";
import { EventUpdatesButton } from "./event-updates";

export function Calendar2027Section() {
  return (
    <div id="calendar-2027" className="mb-12 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/40 pb-4">
        <h3 className="flex items-center gap-3 font-display text-2xl font-bold uppercase tracking-wide">
          <CalendarDays aria-hidden className="size-5 text-sky-300" /> 2027 Event Calendar
        </h3>
        <p className="text-sm text-white/65">Get an email when registration opens.</p>
      </div>
      <ul className="divide-y divide-white/15 border-b border-white/15">
        {CALENDAR_2027.map((event) => (
          <li key={event.slug} className="grid items-center gap-3 py-6 sm:grid-cols-[1fr_auto] sm:gap-5 lg:grid-cols-[17rem_1fr_auto]">
            <p className="font-display text-lg font-semibold uppercase tracking-wide text-sky-300">
              {event.dateLabel}
              {event.slug === FEATURED_2027.slug ? <span className="ml-3 inline-block text-xs tracking-widest text-white">Next event</span> : null}
            </p>
            <div className="sm:row-start-2 lg:row-start-auto">
              <h4 className="font-display text-2xl font-bold uppercase leading-tight sm:text-3xl">
                <Link href={`/events/${event.slug}`} className="group transition-colors hover:text-sky-300">
                  {event.title} <ArrowUpRight aria-hidden className="mb-1 inline size-5 text-sky-300 transition-transform motion-safe:group-hover:translate-x-1" />
                </Link>
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-white/65">{event.teaser}</p>
            </div>
            <EventUpdatesButton slug={event.slug} className="border border-sky-200/40 bg-transparent shadow-none hover:bg-blue-700 sm:col-start-2 sm:row-span-2 sm:row-start-1 lg:col-start-auto lg:row-span-1 lg:row-start-auto" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CalendarEventCard({ event }: { event: CalendarEvent }) {
  return (
    <article className="card-surface flex h-full flex-col gap-3 border-t-2 border-t-sky-400/80 p-5 sm:p-6">
      <p className="flex items-center gap-2 text-sm font-medium text-sky-300"><CalendarDays aria-hidden className="size-4 shrink-0" />{event.dateLabel}</p>
      <h3 className="font-display text-[1.65rem] font-extrabold uppercase leading-[0.95]">
        <Link href={`/events/${event.slug}`} className="hover:text-brand">{event.title}</Link>
      </h3>
      <p className="text-sm text-white/70">{event.teaser}</p>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-200">Registration coming soon</p>
      <div className="mt-auto pt-2">
        <EventUpdatesButton slug={event.slug} size="sm" className="relative z-20 w-full" />
      </div>
    </article>
  );
}

export function CalendarEventPage({ event }: { event: CalendarEvent }) {
  return (
    <header className="hero-glow relative pt-24 sm:pt-32">
      <Section className="!pt-0">
        <p className="text-sm text-white/50"><Link href="/events" className="hover:text-white">Events</Link> / {event.title}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="warn">Registration coming soon</Badge>
        </div>
        <h1 className="mt-3 max-w-4xl font-display text-4xl font-extrabold uppercase leading-[0.92] sm:text-6xl">{event.title}</h1>
        <p className="mt-4 text-lg text-white/80">{event.dateLabel}</p>
        <p className="mt-3 max-w-2xl text-base text-white/70">{event.teaser}</p>
        {event.details.length ? (
          <ul className="mt-4 max-w-2xl space-y-1 text-white/75">
            {event.details.map((line) => <li key={line}>{line}</li>)}
          </ul>
        ) : null}
        <div className="mt-6">
          <EventUpdatesButton slug={event.slug} className="w-full sm:w-auto" />
        </div>
      </Section>
    </header>
  );
}
