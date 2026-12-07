"use client";

import Image from "next/image";
import { ArrowUpRight, Snowflake } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ButtonLink } from "./btn";
import { HeroItem, HeroStagger, Reveal } from "./reveal";
import { ICED_OUT } from "@/lib/events/iced-out";

export function IcedOutHero() {
  const reduce = useReducedMotion();

  return (
    <section className="iced-hero grain relative isolate flex min-h-[100svh] items-end overflow-hidden pb-16 pt-28 sm:items-center sm:pb-24">
      {/* Mobile: flyer as full-bleed background */}
      <div className="absolute inset-0 -z-10 lg:hidden">
        <Image
          src={ICED_OUT.programImage.src}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover object-[70%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#04101f]/75 to-[#04101f]/55" aria-hidden />
      </div>

      {/* Desktop: flyer as edge-to-edge right visual plane (no inset/card chrome) */}
      <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[54%] lg:block" aria-hidden>
        <Image
          src={ICED_OUT.programImage.src}
          alt=""
          fill
          priority
          unoptimized
          sizes="54vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#04101f] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#080808] to-transparent" />
      </div>

      {!reduce ? (
        <>
          <motion.span
            className="pointer-events-none absolute left-[10%] top-[20%] text-sky-200/40"
            aria-hidden
            animate={{ y: [0, 16, 0], opacity: [0.25, 0.55, 0.25] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <Snowflake className="size-5" />
          </motion.span>
          <motion.span
            className="pointer-events-none absolute left-[38%] top-[42%] text-sky-100/30 lg:left-[30%]"
            aria-hidden
            animate={{ y: [0, 22, 0], opacity: [0.2, 0.45, 0.2] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
          >
            <Snowflake className="size-7" />
          </motion.span>
        </>
      ) : null}

      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
        <HeroStagger className="max-w-xl lg:max-w-2xl">
          <HeroItem>
            <p className="eyebrow mb-4 flex items-center gap-3 text-sky-300">
              <span className="h-px w-10 bg-sky-300" /> {ICED_OUT.presentedBy}
            </p>
          </HeroItem>
          <HeroItem>
            <h1 className="display-xl text-[4.6rem] italic tracking-tight text-white drop-shadow-[0_10px_40px_rgba(4,16,31,0.65)] sm:text-[7.5rem] lg:text-[9.5rem]">
              {ICED_OUT.brand}
            </h1>
          </HeroItem>
          <HeroItem>
            <p className="mt-2 max-w-fit bg-[#0a1f3d]/90 px-3 py-1.5 font-display text-sm font-bold uppercase tracking-[0.18em] text-sky-100 sm:text-base">
              {ICED_OUT.programLabel}
            </p>
          </HeroItem>
          <HeroItem>
            <p className="mt-5 max-w-xl text-base text-white/80 sm:text-xl">{ICED_OUT.support}</p>
          </HeroItem>
          <HeroItem>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={ICED_OUT.signupUrl} external size="lg" className="iced-cta">
                {ICED_OUT.ctaLabel} <ArrowUpRight className="size-5" />
              </ButtonLink>
              <ButtonLink href="#iced-out-schedule" size="lg" variant="outline">
                View schedule
              </ButtonLink>
            </div>
          </HeroItem>
        </HeroStagger>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#080808] to-transparent lg:hidden" aria-hidden />
    </section>
  );
}

export function IcedOutScheduleSection() {
  return (
    <section id="iced-out-schedule" className="iced-panel relative isolate scroll-mt-24 overflow-hidden border-y border-sky-400/15">
      <div className="mx-auto grid max-w-7xl lg:grid-cols-2 lg:items-stretch">
        <div className="flex flex-col justify-center px-5 py-16 sm:px-8 sm:py-20 lg:pr-12">
          <Reveal>
            <p className="eyebrow mb-4 text-sky-300">Session times</p>
            <h2 className="display-xl text-5xl text-white sm:text-6xl">{ICED_OUT.scheduleTitle}</h2>
            <p className="mt-4 max-w-lg text-base text-white/70 sm:text-lg">{ICED_OUT.scheduleNote}</p>
            <ul className="mt-8 divide-y divide-sky-300/20 border-y border-sky-300/20">
              {ICED_OUT.sessions.map((session) => (
                <li key={session.grades} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                  <span className="font-display text-xl font-bold uppercase tracking-wide text-white">{session.grades}</span>
                  <span className="font-display text-lg font-semibold tracking-wide text-sky-200">{session.time}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <ButtonLink href={ICED_OUT.signupUrl} external size="lg" className="iced-cta">
                {ICED_OUT.ctaLabel} <ArrowUpRight className="size-5" />
              </ButtonLink>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.08} className="relative min-h-[28rem] lg:min-h-full">
          <Image
            src={ICED_OUT.scheduleImage.src}
            alt={ICED_OUT.scheduleImage.alt}
            fill
            unoptimized
            className="object-cover object-center"
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        </Reveal>
      </div>
    </section>
  );
}
