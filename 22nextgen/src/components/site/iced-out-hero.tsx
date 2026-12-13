import Image from "next/image";
import { Anton } from "next/font/google";
import { ArrowDown, ArrowUpRight, CalendarDays, FileImage, MapPin, Trophy } from "lucide-react";
import { ICED_OUT } from "@/lib/events/iced-out";
import { ButtonLink } from "./btn";
import styles from "./iced-out.module.css";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const [iced, out] = ICED_OUT.brand.split(" ");

function SignupLink() {
  return (
    <ButtonLink href={ICED_OUT.signupUrl} external size="lg" className={styles.signup}>
      {ICED_OUT.ctaLabel} <ArrowUpRight aria-hidden className="size-5" />
    </ButtonLink>
  );
}

export function IcedOutHero() {
  return (
    <section className={styles.hero} aria-labelledby="program-title">
      <div className={styles.stage}>
        <picture className={styles.scene}>
          <source media="(max-width: 47.99rem)" srcSet="/promo/iced-out/runner-mobile.webp" />
          <Image src="/promo/iced-out/runner.webp" alt="" fill loading="eager" fetchPriority="high" unoptimized />
        </picture>
        <div className={styles.snow} aria-hidden />
        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div className={styles.copy}>
            <p className="kicker">{ICED_OUT.presentedBy}</p>
            <h1 id="program-title" className={`${anton.className} ${styles.title}`}>
              {iced} <span>{out}</span>
            </h1>
            <p className={styles.program}>{ICED_OUT.programLabel}</p>
            <div className={styles.details}>
              <span><CalendarDays aria-hidden />{ICED_OUT.dates}</span>
              <span><MapPin aria-hidden />{ICED_OUT.location}</span>
            </div>
            <p className="mt-2 font-semibold text-sky-200">Grades 2–12 &nbsp; · &nbsp; From ${ICED_OUT.singlePrice}</p>
            <div className={styles.actions}>
              <SignupLink />
              <ButtonLink href="/combine-results" size="lg" variant="outline">
                See results <Trophy aria-hidden className="size-5" />
              </ButtonLink>
            </div>
            <a href="#iced-out-schedule" className="mt-2 inline-flex min-h-11 items-center gap-2 font-medium text-sky-200 hover:text-white">
              View schedule <ArrowDown aria-hidden className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function IcedOutScheduleSection() {
  return (
    <section id="iced-out-schedule" className={styles.schedule} aria-labelledby="schedule-title">
      <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 py-10 sm:px-8 md:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-16">
        <div className="rise-in">
          <p className="kicker">ICED OUT · {ICED_OUT.dates}</p>
          <h2 id="schedule-title" className="display-xl mt-4 text-5xl italic sm:text-6xl">Schedule &amp; pricing</h2>
          <p className="mt-5 font-bold">{ICED_OUT.venue}</p>
          <p className="text-slate-700">{ICED_OUT.address}</p>
          <a className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue-800 underline underline-offset-4"
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ICED_OUT.address)}`} target="_blank" rel="noopener noreferrer">
            Get directions <ArrowUpRight aria-hidden className="size-4" />
          </a>
          <dl className="mt-2 divide-y divide-blue-900/15 border-y border-blue-900/15">
            {[
              ["Saturday offense", ICED_OUT.singlePrice],
              ["Sunday defense", ICED_OUT.singlePrice],
              ["Both days", ICED_OUT.bundlePrice],
            ].map(([label, price]) => (
              <div key={label} className="flex justify-between py-3 font-medium"><dt>{label}</dt><dd className="font-bold">${price}</dd></div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            {([["Program flyer", ICED_OUT.programImage], ["Schedule flyer", ICED_OUT.scheduleImage]] as const).map(([label, flyer]) => (
              <a key={label} href={flyer.src} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-blue-800 hover:underline">
                <FileImage aria-hidden className="size-4" />{label}<ArrowUpRight aria-hidden className="size-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="rise-in">
          <h3 className="mb-3 font-display text-3xl font-bold uppercase">{ICED_OUT.scheduleTitle}</h3>
          <p className="mb-4 text-slate-700">{ICED_OUT.scheduleNote}</p>
          <div className="divide-y divide-blue-900/20 border-y border-blue-900/20">
            {ICED_OUT.sessions.map(({ grades, time }) => (
              <details key={grades} className="family-fold">
                <summary>{grades}</summary>
                <div className="grid gap-2 text-blue-900">
                  {["Saturday offense", "Sunday defense"].map(day => (
                    <p key={day} className="flex flex-wrap justify-between gap-x-3"><span>{day}</span><strong>{time}</strong></p>
                  ))}
                </div>
              </details>
            ))}
          </div>
          <div className="mt-7"><SignupLink /></div>
        </div>
      </div>
    </section>
  );
}
