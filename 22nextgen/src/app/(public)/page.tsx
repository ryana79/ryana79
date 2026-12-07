import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/data/settings";
import { getFeaturedAthletes, getLatestArticles, getLeaderboard, getSponsors, getTestTypes, getUpcomingEvents } from "@/lib/data/public";
import { EventPromoSection, FeaturedAthletesSection, LeaderboardsSection, MembershipPromo, NewsSection, SponsorsSection, UpcomingEventsSection } from "@/components/site/home-sections";
import { IcedOutHero, IcedOutScheduleSection } from "@/components/site/iced-out-hero";
import { Calendar2027Section, CalendarSpotlight } from "@/components/site/event-calendar";
import { BRAND } from "@/lib/site";
import { ICED_OUT } from "@/lib/events/iced-out";
import { mergeTurkeyBowl } from "@/lib/events/turkey-bowl";
import { isCalendar2027 } from "@/lib/events/calendar-2027";

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: `${ICED_OUT.brand} | ${BRAND.name} 8-Week Football Program` },
  description:
    "ICED OUT is an 8-week football performance program from 22 Fitness × 22 NEXT GEN in Monroe, NJ — Jan 9 to Feb 28, 2027. Saturday offense, Sunday defense. Sign up online.",
  alternates: { canonical: "/" },
  openGraph: {
    title: `${ICED_OUT.brand} | ${BRAND.name}`,
    description: ICED_OUT.support,
    images: [{ url: ICED_OUT.programImage.src, width: ICED_OUT.programImage.width, height: ICED_OUT.programImage.height, alt: ICED_OUT.programImage.alt }],
  },
};

export default async function HomePage() {
  const settings = await getPublicSettings();
  const cfg = settings.homepage;
  const [events, featured, articles, sponsors, tests] = await Promise.all([
    cfg.events.enabled || cfg.event_promo.enabled ? getUpcomingEvents(3) : Promise.resolve([]),
    cfg.athletes.enabled ? getFeaturedAthletes(4) : Promise.resolve({ athletes: [], metrics: new Map() }),
    cfg.news.enabled ? getLatestArticles(3) : Promise.resolve([]),
    cfg.sponsors.enabled ? getSponsors() : Promise.resolve([]),
    cfg.leaderboards.enabled ? getTestTypes() : Promise.resolve([]),
  ]);
  const boards = cfg.leaderboards.enabled ? await Promise.all(tests.map((t) => getLeaderboard(t.slug, {}, 5))) : [];
  const listedEvents = mergeTurkeyBowl(events).filter((event) => !isCalendar2027(event.slug));

  return (
    <>
      <IcedOutHero />
      <IcedOutScheduleSection />
      {cfg.event_promo.enabled ? <EventPromoSection cfg={cfg.event_promo} featured={listedEvents[0] ?? null} spotlight={<CalendarSpotlight />} afterFeature={<Calendar2027Section embedded />} /> : null}
      {cfg.events.enabled ? <UpcomingEventsSection cfg={cfg.events} events={listedEvents} /> : null}
      {cfg.athletes.enabled ? <FeaturedAthletesSection cfg={cfg.athletes} athletes={featured.athletes} metrics={featured.metrics} /> : null}
      {cfg.leaderboards.enabled ? <LeaderboardsSection cfg={cfg.leaderboards} boards={boards} /> : null}
      {cfg.news.enabled ? <NewsSection cfg={cfg.news} articles={articles} /> : null}
      {cfg.membership.enabled ? <MembershipPromo cfg={cfg.membership} membership={settings.membership} /> : null}
      {cfg.sponsors.enabled ? <SponsorsSection cfg={cfg.sponsors} sponsors={sponsors} /> : null}
    </>
  );
}
