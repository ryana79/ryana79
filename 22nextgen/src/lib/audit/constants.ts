import type {
  AuditGrade,
  AwardCategory,
  CoreTestSlug,
  PriorityCode,
  ScheduleDivisionKey,
  VerificationFlagCode,
} from "./types";

export const CORE_TEST_SLUGS: readonly CoreTestSlug[] = [
  "forty_yard_dash",
  "shuttle_5_10_5",
  "vertical_jump",
  "broad_jump",
] as const;

export const CORE_TEST_META: Record<
  CoreTestSlug,
  { name: string; unit: "s" | "in"; direction: "lower_is_better" | "higher_is_better"; decimals: number }
> = {
  forty_yard_dash: { name: "40-Yard Dash", unit: "s", direction: "lower_is_better", decimals: 2 },
  shuttle_5_10_5: { name: "5-10-5 Shuttle", unit: "s", direction: "lower_is_better", decimals: 2 },
  vertical_jump: { name: "Vertical Jump", unit: "in", direction: "higher_is_better", decimals: 1 },
  broad_jump: { name: "Broad Jump", unit: "in", direction: "higher_is_better", decimals: 0 },
};

export const AUDIT_GRADES: readonly AuditGrade[] = [2, 3, 4, 5, 6, 7, 8, 9] as const;

export function gradeLabel(grade: number | null): string {
  if (grade === null || !Number.isInteger(grade)) return "Missing";
  const suffixes: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
  const s = grade >= 11 && grade <= 13 ? "th" : (suffixes[grade % 10] ?? "th");
  return `${grade}${s} Grade`;
}

export const PRIORITY_DEFINITIONS: Record<PriorityCode, { code: PriorityCode; label: string; shortLabel: string; rank: number }> = {
  P1: { code: "P1", label: "P1 — MVP / Award Winner", shortLabel: "MVP / Award", rank: 1 },
  P2: { code: "P2", label: "P2 — Elite Combine Performer", shortLabel: "Elite Combine", rank: 2 },
  P3: { code: "P3", label: "P3 — Football Ranking Candidate", shortLabel: "Ranking Candidate", rank: 3 },
  P4: { code: "P4", label: "P4 — Performance Verification Required", shortLabel: "Verification", rank: 4 },
  P5: { code: "P5", label: "P5 — Completely Missing Combine Data", shortLabel: "Completely Missing", rank: 5 },
  P6: { code: "P6", label: "P6 — Partially Missing Combine Data", shortLabel: "Partially Missing", rank: 6 },
};

export const PRIORITY_ORDER: readonly PriorityCode[] = ["P1", "P2", "P3", "P4", "P5", "P6"] as const;

export const SCHEDULE_DIVISIONS: Record<
  ScheduleDivisionKey,
  { key: ScheduleDivisionKey; label: string; timeBlock: string; grades: readonly number[]; sortOrder: number }
> = {
  "2nd-3rd": { key: "2nd-3rd", label: "2nd–3rd Grade", timeBlock: "9:00 AM–10:20 AM", grades: [2, 3], sortOrder: 1 },
  "4th-5th": { key: "4th-5th", label: "4th–5th Grade", timeBlock: "11:00 AM–12:20 PM", grades: [4, 5], sortOrder: 2 },
  "6th-7th": { key: "6th-7th", label: "6th–7th Grade", timeBlock: "1:00 PM–2:20 PM", grades: [6, 7], sortOrder: 3 },
  "8th-9th": { key: "8th-9th", label: "8th–9th Grade", timeBlock: "3:00 PM–4:20 PM", grades: [8, 9], sortOrder: 4 },
  unassigned: { key: "unassigned", label: "Unassigned (Missing / Other Grade)", timeBlock: "TBD — Confirm Grade First", grades: [], sortOrder: 5 },
};

export const SCHEDULE_DIVISION_ORDER: readonly ScheduleDivisionKey[] = [
  "2nd-3rd",
  "4th-5th",
  "6th-7th",
  "8th-9th",
  "unassigned",
] as const;

export function divisionForGrade(grade: number | null): ScheduleDivisionKey {
  if (grade === 2 || grade === 3) return "2nd-3rd";
  if (grade === 4 || grade === 5) return "4th-5th";
  if (grade === 6 || grade === 7) return "6th-7th";
  if (grade === 8 || grade === 9) return "8th-9th";
  return "unassigned";
}

export const AWARD_CATEGORIES: { value: AwardCategory; label: string }[] = [
  { value: "overall_mvp", label: "Overall MVP" },
  { value: "offensive_mvp", label: "Offensive MVP" },
  { value: "defensive_mvp", label: "Defensive MVP" },
  { value: "youth_division_mvp", label: "Youth Division MVP" },
  { value: "older_division_mvp", label: "Older Division MVP" },
  { value: "all_star", label: "All-Star Selection" },
  { value: "coach_standout", label: "Coach-Nominated Standout" },
  { value: "other", label: "Other Award" },
];

export const AWARD_CATEGORY_LABELS: Record<AwardCategory, string> = Object.fromEntries(
  AWARD_CATEGORIES.map((c) => [c.value, c.label]),
) as Record<AwardCategory, string>;

export const VERIFICATION_FLAG_LABELS: Record<VerificationFlagCode, string> = {
  exceptionally_fast_40: "Exceptionally fast 40-yard dash",
  exceptionally_fast_shuttle: "Exceptionally fast 5-10-5 shuttle",
  unusually_high_vertical: "Unusually high vertical jump",
  unusually_long_broad: "Unusually long broad jump",
  grade_statistical_outlier: "Grade-cohort statistical outlier",
  inconsistent_cross_test: "Inconsistent performance across tests",
  potential_data_entry_error: "Potential measurement / data-entry error",
  inconsistent_units: "Incorrect or inconsistent measurement units",
  attempt_discrepancy: "Large discrepancy across test attempts",
  invalid_or_rejected_measurement: "Invalid or rejected measurement",
};

/**
 * Classifies freeform award text (from spreadsheets or athletes.awards) into structured MVP / standout categories.
 */
export function classifyAwardText(raw: string): AwardCategory {
  const s = raw.toLowerCase().trim();
  if (!s) return "other";
  if (/\byouth\b/.test(s) && /\bmvp\b/.test(s)) return "youth_division_mvp";
  if (/\b(older|upper|senior)\b/.test(s) && /\bmvp\b/.test(s)) return "older_division_mvp";
  if (/\b(offen(se|sive)|off\.?)\b/.test(s) && /\bmvp\b/.test(s)) return "offensive_mvp";
  if (/\b(defen(se|sive)|def\.?)\b/.test(s) && /\bmvp\b/.test(s)) return "defensive_mvp";
  if (/\b(overall|camp|event|turkey\s*bowl|combine)\b/.test(s) && /\bmvp\b/.test(s)) return "overall_mvp";
  if (/\bmvp\b/.test(s)) return "overall_mvp";
  if (/\ball[-\s]*star\b/.test(s)) return "all_star";
  if (/\b(coach|standout|nominee|nominated|top\s*performer)\b/.test(s)) return "coach_standout";
  return "other";
}

/**
 * Grade-aware thresholds for flagging exceptional youth performances requiring re-timing / re-measurement.
 * Values better than `exceptional` are flagged for verification; values outside `[hardMin, hardMax]`
 * are additionally flagged as potential measurement or data-entry errors.
 */
export const GRADE_VERIFICATION_THRESHOLDS: Record<
  CoreTestSlug,
  {
    exceptionalByGrade: Record<AuditGrade, number>;
    exceptionalUnknownGrade: number;
    hardMin: number;
    hardMax: number;
    maxAttemptSpread: number;
  }
> = {
  forty_yard_dash: {
    // lower is better (seconds)
    exceptionalByGrade: { 2: 6.0, 3: 5.8, 4: 5.5, 5: 5.3, 6: 5.1, 7: 4.9, 8: 4.7, 9: 4.55 },
    exceptionalUnknownGrade: 4.65,
    hardMin: 4.1,
    hardMax: 9.5,
    maxAttemptSpread: 0.6,
  },
  shuttle_5_10_5: {
    // lower is better (seconds)
    exceptionalByGrade: { 2: 5.3, 3: 5.15, 4: 4.95, 5: 4.8, 6: 4.65, 7: 4.5, 8: 4.35, 9: 4.2 },
    exceptionalUnknownGrade: 4.3,
    hardMin: 3.75,
    hardMax: 8.0,
    maxAttemptSpread: 0.55,
  },
  vertical_jump: {
    // higher is better (inches)
    exceptionalByGrade: { 2: 19, 3: 21, 4: 23, 5: 25, 6: 27, 7: 30, 8: 33, 9: 36 },
    exceptionalUnknownGrade: 34,
    hardMin: 8,
    hardMax: 44,
    maxAttemptSpread: 6,
  },
  broad_jump: {
    // higher is better (inches)
    exceptionalByGrade: { 2: 72, 3: 78, 4: 84, 5: 90, 6: 96, 7: 104, 8: 112, 9: 120 },
    exceptionalUnknownGrade: 114,
    hardMin: 40,
    hardMax: 135,
    maxAttemptSpread: 15,
  },
};

export const SCORING_METHODOLOGY =
  "Grade-Relative Composite Scoring (Top 10 Overall per Grade 2nd–9th): Athletes must have valid results in all four core combine tests (40-Yard Dash, 5-10-5 Shuttle, Vertical Jump, Broad Jump); missing tests are never estimated or fabricated. Within each individual grade, every athlete receives a mid-rank percentile score (0–100, higher is better, ties share equal credit) for each test relative to peers in that grade. The Overall Grade-Relative Score is the unweighted average of the four test percentiles (0–100), with average grade-relative z-score used to break ties.";

export const WINTER_COMBINE_SLUG = "winter-combine-2026";

/**
 * Draft template for the FREE Winter Combine (Dec 30–31, 2026).
 * Deliberately leaves venue, street address, city, state, postal code, and Jotform URL empty
 * until Colin provides verified details.
 */
export const WINTER_COMBINE_DRAFT_EVENT = {
  slug: WINTER_COMBINE_SLUG,
  title: "2026 Winter Combine",
  event_type: "combine",
  summary:
    "FREE two-day Winter Combine on December 30–31, 2026 for grades 2–9 to identify elite athletes, verify standout performances, recover missing combine data, and build credible statewide rankings.",
  description:
    "<p>22 NEXT GEN is hosting a <strong>FREE Winter Combine</strong> on <strong>December 30–31, 2026</strong> for grades 2–9.</p><p>The purpose of the Winter Combine is to identify elite athletes, verify exceptional performances, recover missing combine data, and establish credible statewide athlete rankings.</p><p>Grade-division sessions run at the same times on both December 30 and December 31. Specific date assignments are confirmed only after each family confirms availability.</p>",
  event_date: "2026-12-30",
  start_time: "09:00",
  end_time: "16:20",
  time_zone: "America/New_York",
  venue_name: null,
  address_line: null,
  city: null,
  state: null,
  postal_code: null,
  region: null,
  eligible_age_min: null,
  eligible_age_max: null,
  eligible_grades: [2, 3, 4, 5, 6, 7, 8, 9],
  eligible_grad_years: [],
  eligibility_notes:
    "Grades 2–9. All four grade divisions run on both December 30 and December 31, 2026. Do not assign a specific date until athlete availability is confirmed.",
  price_cents: 0,
  price_note: "FREE",
  capacity: null,
  registration_status: "coming_soon",
  itinerary: [
    {
      time: "9:00 AM – 10:20 AM",
      title: "2nd–3rd Grade Division",
      description: "Available on December 30 and December 31, 2026 (date assigned after availability is confirmed).",
    },
    {
      time: "11:00 AM – 12:20 PM",
      title: "4th–5th Grade Division",
      description: "Available on December 30 and December 31, 2026 (date assigned after availability is confirmed).",
    },
    {
      time: "1:00 PM – 2:20 PM",
      title: "6th–7th Grade Division",
      description: "Available on December 30 and December 31, 2026 (date assigned after availability is confirmed).",
    },
    {
      time: "3:00 PM – 4:20 PM",
      title: "8th–9th Grade Division",
      description: "Available on December 30 and December 31, 2026 (date assigned after availability is confirmed).",
    },
  ],
  faqs: [
    {
      question: "How much does the Winter Combine cost?",
      answer: "The December 30–31, 2026 Winter Combine is FREE for invited and participating athletes.",
    },
    {
      question: "Will my athlete attend on December 30 or December 31?",
      answer:
        "All four grade-division time blocks are offered on both December 30 and December 31, 2026. Specific date assignments are made only after family availability is confirmed.",
    },
  ],
  hero_image_path: null,
  card_image_path: null,
  gallery: [],
  jotform_form_id: null,
  jotform_url: null,
  featured: false,
  status: "draft" as const,
  seo_title: "2026 FREE Winter Combine (Dec 30–31, 2026)",
  seo_description:
    "FREE 22 NEXT GEN Winter Combine on December 30–31, 2026 for grades 2–9. Verify combine metrics, recover missing data, and earn statewide ranking consideration.",
};
