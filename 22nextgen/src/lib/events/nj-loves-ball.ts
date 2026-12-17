import { todayInNJ } from "@/lib/format";
import type { EventRow } from "@/lib/types";

/** Public slug. The page lives at /events/nj-loves-ball. */
export const NJ_LOVES_BALL_SLUG = "nj-loves-ball";

export const NJ_LOVES_BALL_COPY = {
  brand: "NJ LOVES BALL",
  tagline: "For the love of the game",
  lead: "750 ATHLETES. FIVE DIVISIONS. ONE STAGE.",
  presentedBy: "Presented by 22 NEXT GEN",
  title: "NJ Loves Ball",
  summary:
    "A one-day football showcase with verified athletic testing, position coaching, live competition, and official 22 NEXT GEN rankings. Open to grades 2–12.",
  dateLabel: "Monday, February 15, 2027",
  dateNote: "Presidents’ Day",
  hoursLabel: "8:00 AM – 7:00 PM",
  locationLabel: "Daniel P. Ryan Field, Monroe Township, NJ",
  locationNote: "Hosted by Monroe Wolverines",
  gradesLabel: "Grades 2–12",
  statusLabel: "Registration coming soon",
  intro:
    "Athletes test, train, and compete in one day — then earn eligibility for official rankings and awards on 22nextgen.com.",
  receive: [
    "40-yard dash, 5-10-5 agility, broad jump, and vertical jump",
    "Positional drills and evaluation",
    "Competitive 1-on-1s, 3-on-2s, and live 7-on-7s",
    "Professional player photography",
    "Eligibility for official rankings and awards",
  ],
  ctaLabel: "Registration & pricing",
  ctaNote:
    "150 spots per division. The first 50 cost $65 each. The next 100 cost $79 each.",
} as const;

export const NJ_LOVES_BALL_DIVISIONS = Array.from({length:5}, (_,i)=>({id:i+1,capacity:150}));

export const NJ_LOVES_BALL_FORMAT = {
  phaseA: {
    title: "Phase A — Testing and evaluation",
    field1: {
      name: "Field 1 · Combine",
      items: ["40-yard dash (2 lanes)", "5-10-5 agility (2 lanes)", "Broad jump (2 lanes)", "Vertical jump (2 lanes)"],
    },
    field2: {
      name: "Field 2 · Football evaluation",
      items: ["QB / WR / TE", "RB / LB", "DB", "OL / DL"],
    },
    note:
      "Groups switch fields halfway through testing.",
  },
  phaseB: {
    title: "Phase B — Competitive conversion",
    field1: ["WR vs DB", "RB vs LB", "OL vs DL", "Half-field 7-on-7"],
    field2: ["Two 3-on-2 zones", "Football IQ and execution", "Half-field 7-on-7"],
    note:
      "Non-tackle format with age-appropriate contact. Linemen receive separate competitive evaluations. Athletes are matched by age, size, and experience.",
  },
} as const;

export const NJ_LOVES_BALL_RANKINGS = {
  weights: [
    { category: "Verified combine performance", weight: "30%" },
    { category: "Position-specific evaluation", weight: "30%" },
    { category: "Live competitive performance", weight: "30%" },
    { category: "Football IQ and coachability", weight: "10%" },
  ],
  awards: [
    "Top 20 overall per division",
    "Top 3 by position per division",
    "Showcase MVP, Offensive MVP, Defensive MVP, and Fastest Athlete in each division",
  ],
  note: "Combine scores are normalized by grade and position. Verified results and rankings publish on 22nextgen.com.",
} as const;

export const NJ_LOVES_BALL_FAQS = [
  {
    question: "Who can register?",
    answer: "Athletes in grades 2–12. Each of the five divisions has 150 spots.",
  },
  {
    question: "Where is the event?",
    answer: "Monroe Wolverines hosts NJ Loves Ball at Daniel P. Ryan Field in Monroe Township, NJ.",
  },
  {
    question: "How much does registration cost?",
    answer: "The first 50 spots in each division cost $65 each. The next 100 cost $79 each. A spot is confirmed after payment.",
  },
  {
    question: "What should athletes bring?",
    answer: "Cleats, athletic wear, water, and any position-specific gear you normally train in. Full check-in instructions go out after registration is confirmed.",
  },
  {
    question: "Will results be public?",
    answer:
      "Verified combine results and rankings publish on 22nextgen.com for athletes with approved public profiles and parent or guardian consent.",
  },
  {
    question: "Is this tackle football?",
    answer: "No. NJ Loves Ball uses a non-tackle competitive format with age-appropriate contact restrictions.",
  },
] as const;

export const NJ_LOVES_BALL_EVENT: EventRow = {
  id: "nj-loves-ball",
  slug: NJ_LOVES_BALL_SLUG,
  title: NJ_LOVES_BALL_COPY.title,
  event_type: "showcase",
  summary: NJ_LOVES_BALL_COPY.summary,
  description: null,
  event_date: "2027-02-15",
  start_time: "08:00",
  end_time: "19:00",
  time_zone: "America/New_York",
  venue_name: "Daniel P. Ryan Field",
  address_line: null,
  city: "Monroe Township",
  state: "NJ",
  postal_code: null,
  region: "Central Jersey",
  eligible_age_min: null,
  eligible_age_max: null,
  eligible_grades: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  eligible_grad_years: [],
  eligibility_notes: "Five divisions of 150 athletes",
  price_cents: 6500,
  price_note: "First 50 per division $65, then $79",
  capacity: 750,
  registration_status: "coming_soon",
  itinerary: [],
  faqs: [...NJ_LOVES_BALL_FAQS],
  hero_image_path: null,
  card_image_path: null,
  gallery: [],
  jotform_form_id: null,
  jotform_url: null,
  featured: true,
  status: "published",
  published_at: "2026-12-15T00:00:00.000Z",
  seo_title: "NJ Loves Ball | February 15, 2027 Football Showcase",
  seo_description:
    "NJ Loves Ball — for the love of the game. Monday, February 15, 2027. 750 athletes, five divisions, one stage. Grades 2–12 football showcase with testing, competition, and rankings.",
  created_at: "2026-12-15T00:00:00.000Z",
  updated_at: "2026-12-15T00:00:00.000Z",
};

/** Keep the confirmed event details independent of older stored content. */
export function asPublicNjLovesBall(row?: EventRow | null): EventRow {
  return {
    ...NJ_LOVES_BALL_EVENT,
    ...(row ?? {}),
    id: row?.id ?? NJ_LOVES_BALL_EVENT.id,
    slug: NJ_LOVES_BALL_SLUG,
    title: NJ_LOVES_BALL_COPY.title,
    summary: NJ_LOVES_BALL_COPY.summary,
    event_type: "showcase",
    event_date: "2027-02-15",
    start_time: "08:00",
    end_time: "19:00",
    time_zone: "America/New_York",
    venue_name: "Daniel P. Ryan Field",
    address_line: null,
    city: "Monroe Township",
    state: "NJ",
    postal_code: null,
    region: "Central Jersey",
    eligible_grades: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    eligibility_notes: NJ_LOVES_BALL_EVENT.eligibility_notes,
    price_cents: 6500,
    price_note: "First 50 per division $65, then $79",
    capacity: 750,
    registration_status: "coming_soon",
    jotform_form_id: null,
    jotform_url: null,
    featured: true,
    status: "published",
    faqs: NJ_LOVES_BALL_EVENT.faqs,
    hero_image_path: row?.hero_image_path ?? null,
    card_image_path: row?.card_image_path ?? null,
    gallery: row?.gallery ?? [],
    seo_title: NJ_LOVES_BALL_EVENT.seo_title,
    seo_description: NJ_LOVES_BALL_EVENT.seo_description,
  };
}

type EventFilter = { type?: string; region?: string; past?: boolean; today?: string };

function njLovesBallMatches(filter: EventFilter): boolean {
  if (Boolean(filter.past) !== (NJ_LOVES_BALL_EVENT.event_date! < (filter.today ?? todayInNJ()))) return false;
  if (filter.type && filter.type !== "showcase") return false;
  if (filter.region && filter.region !== NJ_LOVES_BALL_EVENT.region) return false;
  return true;
}

/** Keep the showcase available even if its stored row is missing. */
export function mergeNjLovesBall(events: EventRow[], filter: EventFilter = {}): EventRow[] {
  const existing = events.find((event) => event.slug === NJ_LOVES_BALL_SLUG);
  const rest = events.filter((event) => event.slug !== NJ_LOVES_BALL_SLUG);
  if (!njLovesBallMatches(filter)) return rest;
  const event = asPublicNjLovesBall(existing);
  return [event, ...rest].sort((a, b) => (filter.past ? -1 : 1) * (a.event_date ?? "9999").localeCompare(b.event_date ?? "9999"));
}
