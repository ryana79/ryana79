import type { Metadata } from "next";
import { FamilyQuestions } from "@/components/site/family";
import { IcedOutHero, IcedOutScheduleSection } from "@/components/site/iced-out-hero";
import { icedOutShareImage, socialDefaults } from "@/lib/share";
import { BRAND } from "@/lib/site";
import { ICED_OUT } from "@/lib/events/iced-out";

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: `${ICED_OUT.brand} | ${BRAND.name} 8-Week Football Program` },
  description:
    "ICED OUT is an 8-week football performance program from 22 Fitness × 22 NEXT GEN in Monroe, NJ — Jan 9 to Feb 28, 2027. Saturday offense, Sunday defense. Sign up online.",
  alternates: { canonical: "/events/iced-out" },
  openGraph: {
    ...socialDefaults,
    url: "/events/iced-out",
    title: `${ICED_OUT.brand} | ${BRAND.name}`,
    description: ICED_OUT.support,
    images: [icedOutShareImage],
  },
};

export default function Program() {
  return (
    <>
      <IcedOutHero />
      <div className="mx-auto max-w-5xl px-6 pt-10">
        <h2 className="display-xl text-4xl">Eight weekends on the field</h2>
        <p className="mt-3 max-w-2xl text-lg text-slate-300">
          Work on position skills in 75-minute sessions. Practice offense on Saturdays and defense on Sundays. Put
          both sides together in competitive matchups during weeks four and eight.
        </p>
      </div>
      <IcedOutScheduleSection />
      <FamilyQuestions programOnly />
    </>
  );
}
