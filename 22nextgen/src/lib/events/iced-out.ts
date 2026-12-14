/** Prices and venue match the linked checkout. Update both when program details change. */
export const ICED_OUT_SIGNUP_URL = "https://form.jotform.com/263376355201050";

const dates = "Jan 9 – Feb 28, 2027";
const location = "Monroe, NJ";

export const ICED_OUT = {
  brand: "ICED OUT",
  presentedBy: "22 Fitness × 22 NEXT GEN",
  programLabel: "8-Week Football Program",
  dates,
  location,
  support: `${dates} · ${location} · Saturday Offense · Sunday Defense`,
  ctaLabel: "Register for ICED OUT",
  venue: "Danny P Ryan Field",
  address: "34 North State Home Road, Monroe, NJ 08831",
  singlePrice: 249,
  bundlePrice: 399,
  signupUrl: ICED_OUT_SIGNUP_URL,
  programImage: {
    src: "/promo/iced-out/program.jpg",
    alt: "ICED OUT 8-week running back program flyer — real 22 Fitness backs developed this offseason. Sign up online.",
    width: 1199,
    height: 1312,
  },
  /** Full flyer (portrait). Hero uses landscape crops derived from this same flyer. */
  heroImage: {
    src: "/promo/iced-out/backs-flyer.jpg",
    alt: "ICED OUT 8-week running back program flyer with four real 22 Fitness backs developed this offseason",
    width: 1199,
    height: 1312,
  },
  heroDesktop: {
    src: "/promo/iced-out/hero-desktop.jpg",
    alt: "Four real 22 Fitness running backs from the ICED OUT offseason program",
    width: 1920,
    height: 897,
  },
  heroMobile: {
    src: "/promo/iced-out/hero-mobile.jpg",
    alt: "Four real 22 Fitness running backs from the ICED OUT offseason program",
    width: 1080,
    height: 649,
  },
  scheduleImage: {
    src: "/promo/iced-out/schedule.jpg",
    alt: "ICED OUT schedule flyer — grade group session times for Saturday offense and Sunday defense in Monroe, NJ.",
    width: 1122,
    height: 1402,
  },
  scheduleTitle: "Grade groups & times",
  scheduleNote: "Proposed times · 75 minutes per session. Times and groupings may change based on enrollment.",
  sessions: [
    { grades: "Grades 2–3", time: "10:00–11:15 AM ET" },
    { grades: "Grades 4–5", time: "11:30 AM–12:45 PM ET" },
    { grades: "Grades 6–8", time: "1:00–2:15 PM ET" },
    { grades: "High School (9–12)", time: "2:30–3:45 PM ET" },
  ],
} as const;
