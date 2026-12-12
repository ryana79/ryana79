import Image from "next/image";
import { Anton } from "next/font/google";
import { ArrowDown, ArrowUpRight, CalendarDays, FileImage, MapPin, Route, Shield, Timer, Users } from "lucide-react";
import { ICED_OUT } from "@/lib/events/iced-out";
import { ButtonLink } from "./btn";
import styles from "./iced-out.module.css";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const [iced, out] = ICED_OUT.brand.split(" ");

const facts = [
  { icon: Route, label: "Saturday", value: "Offense" },
  { icon: Shield, label: "Sunday", value: "Defense" },
  { icon: Users, label: "Grades", value: "2–12" },
  { icon: Timer, label: "Sessions", value: "75 minutes" },
];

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
            <div className={styles.actions}>
              <SignupLink />
              <ButtonLink href="#iced-out-schedule" size="lg" variant="outline">
                View schedule <ArrowDown aria-hidden className="size-5" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
      <dl className={styles.facts}>
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <dt><Icon aria-hidden strokeWidth={1.65} />{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function IcedOutScheduleSection() {
  return (
    <section id="iced-out-schedule" className={styles.schedule} aria-labelledby="schedule-title">
      <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 py-14 sm:px-8 md:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-24">
        <div className="rise-in">
          <p className="kicker">ICED OUT schedule</p>
          <h2 id="schedule-title" className="display-xl mt-4 text-5xl italic sm:text-6xl lg:text-7xl">{ICED_OUT.scheduleTitle}</h2>
          <p className="mt-5 max-w-md leading-relaxed text-slate-600">{ICED_OUT.scheduleNote}</p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            {([["Program flyer", ICED_OUT.programImage], ["Schedule flyer", ICED_OUT.scheduleImage]] as const).map(([label, flyer]) => (
              <a key={label} href={flyer.src} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-blue-800 hover:underline">
                <FileImage aria-hidden className="size-4" />{label}<ArrowUpRight aria-hidden className="size-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="rise-in">
          <dl className={styles.times}>
            {ICED_OUT.sessions.map((session) => (
              <div key={session.grades}>
                <dt>{session.grades}</dt>
                <dd>{session.time}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7"><SignupLink /></div>
        </div>
      </div>
    </section>
  );
}
