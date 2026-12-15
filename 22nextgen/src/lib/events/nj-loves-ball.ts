import { todayInNJ } from "@/lib/format";
import type { EventRow } from "@/lib/types";

/** Public slug. The page lives at /events/nj-loves-ball. */
export const NJ_LOVES_BALL_SLUG = "nj-loves-ball";

export const NJ_LOVES_BALL_COPY = {
  brand: "NJ LOVES BALL",
  tagline: "For the love of the game",
  lead: "400 ATHLETES. THREE DIVISIONS. ONE STAGE.",
  presentedBy: "Presented by 22 NEXT GEN",
  title: "NJ Loves Ball",
  summary:
    "A one-day football showcase with verified athletic testing, position coaching, live competition, and official 22 NEXT GEN rankings. Open to grades 2–12.",
  dateLabel: "Monday, February 15, 2027",
  dateNote: "Presidents’ Day",
  hoursLabel: "8:00 AM – 7:00 PM",
  locationLabel: "Venue announced soon",
  locationNote: "Two fields · New Jersey",
  gradesLabel: "Grades 2–12",
  statusLabel: "Registration interest open",
  intro:
    "Athletes test, train, and compete in one day — then earn eligibility for official rankings and awards on 22nextgen.com.",
  receive: [
    "40-yard dash, 5-10-5 agility, broad jump, and vertical jump",
    "Positional drills and evaluation",
    "Competitive 1-on-1s, 3-on-2s, and live 7-on-7s",
    "Professional player photography",
    "Eligibility for official rankings and awards",
  ],
  ctaLabel: "Register your interest",
  ctaNote:
    "Tell us which division you want. We will email check-in details, full registration, and waiver steps when the official form opens. Ticket prices are not published yet.",
} as const;

export type NjLovesBallDivisionId = "youth" | "middle" | "high";

export const NJ_LOVES_BALL_DIVISIONS = [
  {
    id: "youth" as const,
    name: "Youth",
    grades: "Grades 2–5",
    gradesShort: "2–5",
    capacity: 100,
    session: "8:00 AM – 11:00 AM",
    checkIn: "7:15 AM",
  },
  {
    id: "middle" as const,
    name: "Middle school",
    grades: "Grades 6–8",
    gradesShort: "6–8",
    capacity: 100,
    session: "11:30 AM – 2:30 PM",
    checkIn: "10:45 AM",
  },
  {
    id: "high" as const,
    name: "High school",
    grades: "Grades 9–12",
    gradesShort: "9–12",
    capacity: 200,
    session: "3:00 PM – 7:00 PM",
    checkIn: "2:15 PM",
  },
] as const;

export const NJ_LOVES_BALL_MASTER_SCHEDULE = [
  { time: "7:15 AM", title: "Youth check-in, media, and group assignments" },
  { time: "8:00–11:00 AM", title: "Youth showcase" },
  { time: "10:45 AM", title: "Middle school check-in" },
  { time: "11:00–11:30 AM", title: "Field reset" },
  { time: "11:30 AM–2:30 PM", title: "Middle school showcase" },
  { time: "2:15 PM", title: "High school check-in" },
  { time: "2:30–3:00 PM", title: "Field reset" },
  { time: "3:00–7:00 PM", title: "High school showcase" },
  { time: "7:00 PM", title: "Event concludes" },
] as const;

export const NJ_LOVES_BALL_SESSION_BREAKDOWN = [
  { activity: "Warm-up", youth: "8:00", middle: "11:30", high: "3:00" },
  { activity: "Testing / positional", youth: "8:10", middle: "11:40", high: "3:10" },
  { activity: "Switch fields", youth: "8:50", middle: "12:20", high: "4:05" },
  { activity: "Testing / positional", youth: "8:55", middle: "12:25", high: "4:10" },
  { activity: "Hydration / reset", youth: "9:35", middle: "1:05", high: "5:05" },
  { activity: "1-on-1s", youth: "9:40", middle: "1:10", high: "5:15" },
  { activity: "3-on-2s", youth: "10:00", middle: "1:30", high: "5:40" },
  { activity: "7-on-7s", youth: "10:20", middle: "1:50", high: "6:05" },
  { activity: "Awards", youth: "10:45", middle: "2:15", high: "6:45" },
] as const;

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
      "Youth and middle school: four groups of 25 (two per field). High school: eight groups of 25 (four per field). Groups switch fields halfway through testing.",
  },
  phaseB: {
    title: "Phase B — Competitive conversion",
    field1: ["WR vs DB", "RB vs LB", "OL vs DL", "Half-field 7-on-7"],
    field2: ["Two 3-on-2 zones", "Football IQ and execution", "Half-field 7-on-7"],
    note:
      "Non-tackle format with age-appropriate contact. Youth grades 2–3 and 4–5 compete separately where appropriate. Linemen receive separate competitive evaluations. Athletes are matched by age, size, and experience.",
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
    "Top 20 overall per division (60 athletes total)",
    "Top 3 by position per division",
    "Showcase MVP, Offensive MVP, Defensive MVP, and Fastest Athlete in each division",
  ],
  note: "Combine scores are normalized by grade and position. Verified results and rankings publish on 22nextgen.com.",
} as const;

export const NJ_LOVES_BALL_FAQS = [
  {
    question: "Who can register?",
    answer: "Athletes in grades 2–12. Choose the Youth (2–5), Middle school (6–8), or High school (9–12) division that matches the athlete’s grade.",
  },
  {
    question: "Where is the event?",
    answer: "The venue is still being confirmed. We will announce the New Jersey location and send directions to registered families before game day.",
  },
  {
    question: "How does registration work right now?",
    answer:
      "Submit your interest by division below. When the official registration form opens, we will email the parent or guardian with capacity status, check-in time, waiver, and media consent steps. Waitlist opens automatically if a division sells out.",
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
  venue_name: null,
  address_line: null,
  city: null,
  state: "NJ",
  postal_code: null,
  region: null,
  eligible_age_min: null,
  eligible_age_max: null,
  eligible_grades: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  eligible_grad_years: [],
  eligibility_notes: "Youth 2–5 · Middle school 6–8 · High school 9–12",
  price_cents: null,
  price_note: null,
  capacity: 400,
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
    "NJ Loves Ball — for the love of the game. Monday, February 15, 2027. 400 athletes, three divisions, one stage. Grades 2–12 football showcase with testing, competition, and rankings.",
  created_at: "2026-12-15T00:00:00.000Z",
  updated_at: "2026-12-15T00:00:00.000Z",
};

/** Public copy wins so venue and prices stay unpublished until they are confirmed. */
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
    venue_name: null,
    address_line: null,
    city: null,
    state: "NJ",
    postal_code: null,
    region: null,
    eligible_grades: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    eligibility_notes: NJ_LOVES_BALL_EVENT.eligibility_notes,
    price_cents: null,
    price_note: null,
    capacity: 400,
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
  if (filter.region) return false;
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

export function divisionById(id: string) {
  return NJ_LOVES_BALL_DIVISIONS.find((division) => division.id === id) ?? null;
}
