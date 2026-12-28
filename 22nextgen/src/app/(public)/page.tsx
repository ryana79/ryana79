import Link from "next/link";
import { DEFAULT_HOMEPAGE, getPublicSettings } from "@/lib/data/settings";
import { getSponsors, getUpcomingEvents, getLatestArticles, getArticleBySlug } from "@/lib/data/public";
import { Hero, NewsSection, SponsorsSection } from "@/components/site/home-sections";
import { FamilyEvents, FamilyQuestions, FamilySearch } from "@/components/site/family";
import { mergeCalendarEvents } from "@/lib/events/calendar-2027";
import { mergeNjLovesBall } from "@/lib/events/nj-loves-ball";
import { todayInNJ } from "@/lib/format";
import { ICED_OUT } from "@/lib/events/iced-out";
export const revalidate = 60;
export const metadata = {
  title: { absolute: "22 NEXT GEN | New Jersey youth football, events and results" },
  description:
    "Find youth football training and showcases in New Jersey, explore approved athlete profiles and compare verified combine results.",
  alternates: { canonical: "/" },
};
export default async function Home() {
  const { homepage: c } = await getPublicSettings();
  const h = c.hero,
    today = todayInNJ(),
    active = today <= "2027-02-28";
  const [events, news, sponsors] = await Promise.all([getUpcomingEvents(6), getLatestArticles(), getSponsors()]);
  const upcoming = mergeCalendarEvents(mergeNjLovesBall(events)).slice(0, 5);
  const scheduled = h.enabled && h.start_day && h.end_day && today >= h.start_day && today <= h.end_day;
  const article = (h.primary_cta_href || "").match(/^\/news\/([^/?#]+)/);
  const show = scheduled && (!article || (await getArticleBySlug(article[1])));
  const hero = show
    ? h
    : {
        ...DEFAULT_HOMEPAGE.hero,
        headline: "22 NEXT GEN",
        subhead: "New Jersey youth football",
        tagline: "Train for your position. Find your next showcase. See how your game is changing.",
        background_image_path: ICED_OUT.heroDesktop.src,
        secondary_cta_label: "Verified results",
        secondary_cta_href: "/combine-results",
      };
  return (
    <>
      <Hero hero={hero} />
      <div id="iced-out-schedule" className="scroll-mt-24 bg-[#1049c9]">
        <Link
          href="/events/iced-out#iced-out-schedule"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8"
        >
          <span>
            <strong className="mr-4 font-display text-2xl italic">ICED OUT</strong>
            {active ? "Jan 9 – Feb 28, 2027 · Monroe, NJ · Grades 2–12 · From $249" : "Winter 2027 archive"}
          </span>
          <strong>{active ? "Schedule and pricing" : "Program details"} →</strong>
        </Link>
      </div>
      {(c.athletes.enabled || c.leaderboards.enabled) && <FamilySearch />}
      {c.events.enabled && upcoming.length > 0 && <FamilyEvents events={upcoming} />}
      {c.news.enabled && news.length > 0 && <NewsSection cfg={c.news} articles={news} />}
      <FamilyQuestions />
      {c.sponsors.enabled && sponsors.length > 0 && <SponsorsSection cfg={c.sponsors} sponsors={sponsors} />}
    </>
  );
}
