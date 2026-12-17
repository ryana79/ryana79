import { calendarEvent } from "@/lib/events/calendar-2027";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { ICED_OUT as program } from "@/lib/events/iced-out";
import { NJ_LOVES_BALL_SLUG } from "@/lib/events/nj-loves-ball";
import { dateParts } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { Btn, ButtonLink } from "./btn";
import { Section, SectionHeader } from "./section";

export function NameSearch({ value = "", results = false }: { value?: string; results?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Athlete name</span>
        <Search aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input type="search" name="q" defaultValue={value} placeholder="Athlete name" className="field h-12 bg-white/5 pl-10 text-base" maxLength={60} />
      </label>
      <Btn type="submit" className="h-12 px-4">{results ? "Find" : "Search"}</Btn>
    </div>
  );
}

export function Filters({ children, reset, active }: { children: React.ReactNode; reset: string; active: boolean }) {
  return (
    <details className="family-fold rounded-xl border border-white/15 bg-[#0a1423] px-4">
      <summary className="text-sky-200">{active ? "Filters applied" : "Filters"}</summary>
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {children}
        <div className="flex gap-2">
          <Btn type="submit">Apply</Btn>
          <ButtonLink href={reset} variant="ghost">Reset</ButtonLink>
        </div>
      </div>
    </details>
  );
}

export function FamilyEvents({ events }: { events: EventRow[] }) {
  return (
    <Section id="events" className="py-10 sm:py-12 lg:py-14">
      <SectionHeader eyebrow="On the calendar" title="Upcoming events" href="/events" hrefLabel="All events" className="mb-5 sm:mb-6" />
      <ul id="calendar-2027" className="divide-y divide-white/15 border-y border-white/15">
        {events.map(event => {
          const date = dateParts(event.event_date);
          const entry = calendarEvent(event.slug);
          return (
            <li key={event.slug}>
              <Link href={`/events/${event.slug}`} className="group flex items-center gap-4 py-4 transition-colors hover:bg-sky-400/5 sm:gap-8">
                <div className="w-14 shrink-0 text-center font-display font-bold leading-none">
                  <span className="block text-base tracking-widest text-sky-300">{date?.month}</span>
                  <span className="text-4xl">{date?.day}</span>
                </div>
                <div className="flex-1 border-l border-white/15 pl-4 sm:pl-8">
                  <h3 className="font-display text-xl font-bold uppercase leading-tight group-hover:text-sky-300 sm:text-3xl">{event.title}</h3>
                  <p className="mt-1 text-sm text-white/70">{entry?.endDate ? entry.dateLabel : event.event_date?.slice(0, 4)} · {event.slug === NJ_LOVES_BALL_SLUG ? "Registration & pricing" : event.registration_status === "coming_soon" ? "Registration coming soon" : "View details"}</p>
                </div>
                <ArrowUpRight className="mr-2 size-5 shrink-0 text-sky-300" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function FamilySearch() {
  return (
    <Section tone="surface2" className="py-10 sm:py-12 lg:py-14">
      <div className="grid items-center gap-6 lg:grid-cols-2">
        <div>
          <p className="kicker mb-3">Athletes &amp; results</p>
          <h2 className="display-xl text-4xl italic sm:text-5xl">Find an athlete</h2>
          <p className="mt-3 text-white/75">Search public profiles or look up verified combine results.</p>
        </div>
        <div>
          <form method="get" action="/athletes" role="search" aria-label="Find an athlete"><NameSearch /></form>
          <Link className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-sky-300 hover:underline" href="/combine-results">View combine results <ArrowUpRight className="size-4" /></Link>
        </div>
      </div>
    </Section>
  );
}

const questions = [
  ["Which grades can join ICED OUT?", <>Grades 2–12. Check the <a href="#iced-out-schedule">schedule by grade</a> for proposed session times.</>],
  ["How much does it cost?", <>Offense or defense costs ${program.singlePrice} for eight weeks. Both together cost ${program.bundlePrice}.</>],
  ["Where and when is training?", <>{program.dates} at {program.venue}, {program.address}. Sessions last 75 minutes.</>],
  ["Can my child play both days?", <>Yes. Select the program bundle on the <a href={program.signupUrl}>registration form</a> for Saturday offense and Sunday defense.</>],
  ["What is NJ Loves Ball?", <>A Presidents’ Day football showcase on February 15, 2027 for grades 2–12. See divisions, schedule, and registration interest on the <Link href="/events/nj-loves-ball">NJ Loves Ball</Link> page.</>],
  ["Where can I find Turkey Bowl results?", <>Open the <Link href="/events/turkey-bowl">Turkey Bowl</Link> event page or <Link href="/combine-results">combine results</Link>, then search by athlete name. Only verified results for public profiles appear.</>],
  ["How does a profile become public?", <>A parent or guardian must give consent and 22 NEXT GEN staff must approve the profile. Creating an account does not publish a profile.</>],
  ["How do I reach the team?", <>Send a message through our <Link href="/contact">contact form</Link>. Please leave out children’s personal details.</>],
] as const;

export function FamilyQuestions() {
  return (
    <section id="faq" className="bg-[#edf6ff] text-[#061529]">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_2fr] lg:py-16">
        <h2 className="display-xl text-4xl italic sm:text-5xl">Parent FAQs</h2>
        <div className="divide-y divide-slate-300 border-y border-slate-300">
          {questions.map(([question, answer]) => (
            <details key={question} className="family-fold">
              <summary className="py-3">{question}</summary>
              <div className="leading-relaxed text-slate-700 [&_a]:font-semibold [&_a]:text-blue-800 [&_a]:underline">{answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
