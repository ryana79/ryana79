import Link from "next/link";
import { Anton } from "next/font/google";
import { CalendarDays, ChevronRight, Clock3, MapPin, Users } from "lucide-react";
import { Badge } from "./cards";
import { ButtonLink } from "./btn";
import { TrackClick, TrackView } from "./track";
import { Reveal, HeroItem, HeroStagger } from "./reveal";
import { NjLovesBallRegister } from "./nj-loves-ball-register";
import { eventJsonLd, jsonLdString } from "@/lib/seo";
import {
  NJ_LOVES_BALL_COPY,
  NJ_LOVES_BALL_DIVISIONS,
  NJ_LOVES_BALL_FAQS,
  NJ_LOVES_BALL_FORMAT,
  NJ_LOVES_BALL_MASTER_SCHEDULE,
  NJ_LOVES_BALL_RANKINGS,
  NJ_LOVES_BALL_SESSION_BREAKDOWN,
  NJ_LOVES_BALL_SLUG,
} from "@/lib/events/nj-loves-ball";
import type { EventRow } from "@/lib/types";
import styles from "./nj-loves-ball.module.css";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

export function NjLovesBallPage({ event }: { event: EventRow }) {
  const [brandLead, brandTail] = ["NJ", "LOVES BALL"];

  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(eventJsonLd(event)) }} />
      <TrackView name="event_page_view" params={{ event_slug: event.slug, event_type: event.event_type }} />

      <header className={styles.hero}>
        <div className={styles.pulse} aria-hidden />
        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1 text-sm text-white/50">
            <Link href="/events" className="hover:text-white">
              Events
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-white/80">NJ Loves Ball</span>
          </nav>

          <HeroStagger>
            <HeroItem>
              <p className={styles.kicker}>{NJ_LOVES_BALL_COPY.presentedBy}</p>
            </HeroItem>
            <HeroItem>
              <h1 id="nlb-title" className={`${anton.className} ${styles.brand}`}>
                {brandLead} <span>{brandTail}</span>
              </h1>
            </HeroItem>
            <HeroItem>
              <p className={styles.lead}>{NJ_LOVES_BALL_COPY.lead}</p>
              <p className={styles.tagline}>
                {NJ_LOVES_BALL_COPY.tagline}. {NJ_LOVES_BALL_COPY.intro}
              </p>
            </HeroItem>
            <HeroItem>
              <div className={styles.meta}>
                <span>
                  <CalendarDays aria-hidden />
                  {NJ_LOVES_BALL_COPY.dateLabel} · {NJ_LOVES_BALL_COPY.dateNote}
                </span>
                <span>
                  <Clock3 aria-hidden />
                  {NJ_LOVES_BALL_COPY.hoursLabel}
                </span>
                <span>
                  <MapPin aria-hidden />
                  {NJ_LOVES_BALL_COPY.locationLabel}
                </span>
                <span>
                  <Users aria-hidden />
                  {NJ_LOVES_BALL_COPY.gradesLabel}
                </span>
              </div>
            </HeroItem>
            <HeroItem>
              <div className={styles.cta}>
                <TrackClick name="registration_click" params={{ event_slug: NJ_LOVES_BALL_SLUG, event_type: "showcase", location: "hero" }}>
                  <ButtonLink href="#register" size="lg">
                    {NJ_LOVES_BALL_COPY.ctaLabel}
                  </ButtonLink>
                </TrackClick>
              </div>
            </HeroItem>
          </HeroStagger>
        </div>
      </header>

      <section className={styles.section} aria-labelledby="divisions-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>Three divisions</p>
            <h2 id="divisions-heading" className={styles.title}>
              Pick your stage
            </h2>
            <p className={styles.blurb}>Each division has its own session window and capacity. Register interest for the band that matches the athlete&apos;s grade.</p>
          </Reveal>
          <div className={styles.divisionGrid}>
            {NJ_LOVES_BALL_DIVISIONS.map((division, index) => (
              <Reveal key={division.id} delay={0.08 * index}>
                <a href={`#register`} className={styles.division}>
                  <Badge className="!border-[#e11d48]/40 !bg-[#e11d48]/15 !text-[#fda4af]">{division.grades}</Badge>
                  <p className={styles.divisionName}>{division.name}</p>
                  <p className={styles.divisionMeta}>
                    <strong>{division.session}</strong>
                    <br />
                    Check-in {division.checkIn} · {division.capacity} athlete capacity
                  </p>
                  <span className="mt-auto pt-2 font-display text-sm font-bold uppercase tracking-[0.14em] text-[#fb7185]">
                    Register interest →
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="receive-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>What athletes receive</p>
            <h2 id="receive-heading" className={styles.title}>
              Test. Compete. Get ranked.
            </h2>
            <ul className={styles.receiveList}>
              {NJ_LOVES_BALL_COPY.receive.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="schedule-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>Master schedule</p>
            <h2 id="schedule-heading" className={styles.title}>
              One day. Full slate.
            </h2>
            <p className={styles.blurb}>All times Eastern. Check-in opens before each division session.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <ol className={styles.scheduleList}>
              {NJ_LOVES_BALL_MASTER_SCHEDULE.map((step) => (
                <li key={`${step.time}-${step.title}`} className={styles.scheduleRow}>
                  <span className={styles.scheduleTime}>{step.time}</span>
                  <span>{step.title}</span>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.15}>
            <h3 className="mt-10 font-display text-3xl font-extrabold uppercase">Division session breakdown</h3>
            <div className="mt-4 overflow-x-auto">
              <table className={styles.breakdown}>
                <thead>
                  <tr>
                    <th scope="col">Activity</th>
                    <th scope="col">Youth</th>
                    <th scope="col">Middle</th>
                    <th scope="col">High school</th>
                  </tr>
                </thead>
                <tbody>
                  {NJ_LOVES_BALL_SESSION_BREAKDOWN.map((row) => (
                    <tr key={`${row.activity}-${row.youth}`}>
                      <td>{row.activity}</td>
                      <td>{row.youth}</td>
                      <td>{row.middle}</td>
                      <td>{row.high}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="format-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>Event format</p>
            <h2 id="format-heading" className={styles.title}>
              Two fields. Two phases.
            </h2>
          </Reveal>
          <div className={styles.formatGrid}>
            <Reveal>
              <div className={styles.formatBlock}>
                <h3>{NJ_LOVES_BALL_FORMAT.phaseA.title}</h3>
                <p className="mt-3 text-sm font-semibold text-[#fda4af]">{NJ_LOVES_BALL_FORMAT.phaseA.field1.name}</p>
                <ul>
                  {NJ_LOVES_BALL_FORMAT.phaseA.field1.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="mt-4 text-sm font-semibold text-[#fda4af]">{NJ_LOVES_BALL_FORMAT.phaseA.field2.name}</p>
                <ul>
                  {NJ_LOVES_BALL_FORMAT.phaseA.field2.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-white/60">{NJ_LOVES_BALL_FORMAT.phaseA.note}</p>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className={styles.formatBlock}>
                <h3>{NJ_LOVES_BALL_FORMAT.phaseB.title}</h3>
                <p className="mt-3 text-sm font-semibold text-[#fda4af]">Field 1</p>
                <ul>
                  {NJ_LOVES_BALL_FORMAT.phaseB.field1.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="mt-4 text-sm font-semibold text-[#fda4af]">Field 2</p>
                <ul>
                  {NJ_LOVES_BALL_FORMAT.phaseB.field2.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-white/60">{NJ_LOVES_BALL_FORMAT.phaseB.note}</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="rankings-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>Rankings &amp; awards</p>
            <h2 id="rankings-heading" className={styles.title}>
              Official 22 NEXT GEN board
            </h2>
            <p className={styles.blurb}>{NJ_LOVES_BALL_RANKINGS.note}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className={styles.weights}>
              {NJ_LOVES_BALL_RANKINGS.weights.map((row) => (
                <div key={row.category} className={styles.weightRow}>
                  <span>{row.category}</span>
                  <strong>{row.weight}</strong>
                </div>
              ))}
            </div>
            <ul className="mt-6 space-y-2 text-white/75">
              {NJ_LOVES_BALL_RANKINGS.awards.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section id="register" className={`${styles.section} ${styles.sectionAlt} scroll-mt-20`} aria-labelledby="register-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>Register</p>
            <h2 id="register-heading" className={styles.title}>
              Claim your division
            </h2>
            <p className={styles.blurb}>{NJ_LOVES_BALL_COPY.ctaNote}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className={styles.registerShell}>
              <NjLovesBallRegister />
            </div>
          </Reveal>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="faq-heading">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className={styles.kicker}>FAQ</p>
            <h2 id="faq-heading" className={styles.title}>
              Parents ask
            </h2>
          </Reveal>
          <div className={styles.faq}>
            {NJ_LOVES_BALL_FAQS.map((item) => (
              <details key={item.question}>
                <summary>
                  {item.question}
                  <ChevronRight className="size-4 shrink-0 text-[#fb7185]" />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
