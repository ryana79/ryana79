import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/data/settings";
import { getSponsors, getUpcomingEvents } from "@/lib/data/public";
import { SponsorsSection } from "@/components/site/home-sections";
import { FamilyEvents, FamilyQuestions, FamilySearch } from "@/components/site/family";
import { IcedOutHero, IcedOutScheduleSection } from "@/components/site/iced-out-hero";
import { icedOutShareImage, socialDefaults } from "@/lib/share";
import { BRAND } from "@/lib/site";
import { ICED_OUT } from "@/lib/events/iced-out";
import { mergeCalendarEvents } from "@/lib/events/calendar-2027";
import { mergeNjLovesBall } from "@/lib/events/nj-loves-ball";

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: `${ICED_OUT.brand} | ${BRAND.name} 8-Week Football Program` },
  description:
    "ICED OUT is an 8-week football performance program from 22 Fitness × 22 NEXT GEN in Monroe, NJ — Jan 9 to Feb 28, 2027. Saturday offense, Sunday defense. Sign up online.",
  alternates: { canonical: "/" },
  openGraph: {
    ...socialDefaults,
    url: "/",
    title: `${ICED_OUT.brand} | ${BRAND.name}`,
    description: ICED_OUT.support,
    images: [icedOutShareImage],
  },
};

export default async function HomePage() {
  const settings = await getPublicSettings();
  const cfg = settings.homepage;
  const [events, sponsors] = await Promise.all([
    cfg.events.enabled ? getUpcomingEvents(4) : Promise.resolve([]),
    cfg.sponsors.enabled ? getSponsors() : Promise.resolve([]),
  ]);
  const upcoming = (cfg.event_promo.enabled ? mergeCalendarEvents(mergeNjLovesBall(events)) : mergeNjLovesBall(events)).slice(0, 4);

  return (
    <>
      <IcedOutHero />
      <IcedOutScheduleSection />
      {upcoming.length > 0 && <FamilyEvents events={upcoming} />}
      {(cfg.athletes.enabled || cfg.leaderboards.enabled) && <FamilySearch />}
      <FamilyQuestions />
      {sponsors.length > 0 && <SponsorsSection cfg={cfg.sponsors} sponsors={sponsors} />}
    </>
  );
}
