import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { calendarEnded, type CalendarEvent } from "@/lib/events/calendar-2027";
import { Section } from "./section";
import { Badge } from "./cards";
import { EventUpdatesButton } from "./event-updates";

export function CalendarEventCard({ event }: { event: CalendarEvent }) {
  return (
    <article className="card-surface flex h-full flex-col gap-3 border-t-2 border-t-sky-400/80 p-5 sm:p-6">
      <p className="flex items-center gap-2 text-sm font-medium text-sky-300"><CalendarDays aria-hidden className="size-4 shrink-0" />{event.dateLabel}</p>
      <h3 className="font-display text-[1.65rem] font-extrabold uppercase leading-[0.95]">
        <Link href={`/events/${event.slug}`} className="hover:text-brand">{event.title}</Link>
      </h3>
      <p className="text-sm text-white/70">{event.teaser}</p>
      {calendarEnded(event) ? <p>Past event</p> : <>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-200">Registration coming soon</p>
      <div className="mt-auto pt-2">
        <EventUpdatesButton slug={event.slug} size="sm" className="relative z-20 w-full" />
      </div>
      </>}
    </article>
  );
}

export function CalendarEventPage({ event }: { event: CalendarEvent }) {
  return (
    <header className="hero-glow relative pt-24 sm:pt-32">
      <Section className="!pt-0">
        <p className="text-sm text-white/50"><Link href="/events" className="hover:text-white">Events</Link> / {event.title}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="warn">{calendarEnded(event) ? "Past event" : "Registration coming soon"}</Badge>
        </div>
        <h1 className="mt-3 max-w-4xl font-display text-4xl font-extrabold uppercase leading-[0.92] sm:text-6xl">{event.title}</h1>
        <p className="mt-4 text-lg text-white/80">{event.dateLabel}</p>
        <p className="mt-3 max-w-2xl text-base text-white/70">{event.teaser}</p>
        {event.details.length ? (
          <ul className="mt-4 max-w-2xl space-y-1 text-white/75">
            {event.details.map((line) => <li key={line}>{line}</li>)}
          </ul>
        ) : null}
        {!calendarEnded(event) && <div className="mt-6">
          <EventUpdatesButton slug={event.slug} className="w-full sm:w-auto" />
        </div>}
      </Section>
    </header>
  );
}
