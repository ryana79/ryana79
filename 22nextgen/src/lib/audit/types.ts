export type CoreTestSlug = "forty_yard_dash" | "shuttle_5_10_5" | "vertical_jump" | "broad_jump";

export type AuditGrade = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type AwardCategory =
  | "overall_mvp"
  | "offensive_mvp"
  | "defensive_mvp"
  | "youth_division_mvp"
  | "older_division_mvp"
  | "all_star"
  | "coach_standout"
  | "other";

export type PriorityCode = "P1" | "P2" | "P3" | "P4" | "P5" | "P6";

export type ScheduleDivisionKey = "2nd-3rd" | "4th-5th" | "6th-7th" | "8th-9th" | "unassigned";

export type AvailabilityStatus = "unconfirmed" | "dec_30" | "dec_31" | "either" | "unavailable";
export type InvitationStatus = "pending" | "invited" | "confirmed" | "declined" | "waitlisted";

export type AuditExportSection =
  | "complete"
  | "elite"
  | "mvps"
  | "ranking"
  | "verification"
  | "missing_complete"
  | "missing_partial"
  | "master"
  | "summary";

export type AuditAthleteInput = {
  id: string;
  slug: string;
  first_name: string;
  last_name: string;
  display_name: string | null;
  combine_number: string | null;
  graduation_year: number | null;
  current_grade: number | null;
  primary_position: string | null;
  secondary_position: string | null;
  team: string | null;
  town: string | null;
  state: string | null;
  height_in: number | null;
  weight_lb: number | null;
  awards: string[];
  profile_status: string;
  public_visibility: boolean;
  birth_date: string | null;
  reported_age: number | null;
};

export type AuditCombineResultInput = {
  id: string;
  athlete_id: string;
  event_id: string;
  event_title: string | null;
  event_slug: string | null;
  test_slug: string;
  test_name: string;
  value: number;
  unit: string;
  expected_unit: string;
  attempt_number: number;
  protocol: string;
  tested_on: string | null;
  verification_status: "unverified" | "verified" | "rejected";
  raw_input: string | null;
  notes: string | null;
};

export type AuditAwardInput = {
  id: string;
  athlete_id: string;
  event_id: string | null;
  event_title: string | null;
  award_category: AwardCategory;
  award_label: string;
  division: string | null;
  awarded_on: string | null;
  notes: string | null;
};

export type AuditRankingInput = {
  athlete_id: string;
  ranking_id: string;
  ranking_title: string;
  rank: number;
  status: string;
};

export type AuditInvitationInput = {
  athlete_id: string;
  invitation_status: InvitationStatus;
  availability_status: AvailabilityStatus;
  assigned_date: string | null;
  notes: string | null;
};

export type AuditInput = {
  athletes: AuditAthleteInput[];
  results: AuditCombineResultInput[];
  awards: AuditAwardInput[];
  rankings: AuditRankingInput[];
  invitations?: AuditInvitationInput[];
  siteOrigin?: string;
  referenceDate?: string; // YYYY-MM-DD used only for computing age from birth_date
};

export type VerificationFlagCode =
  | "exceptionally_fast_40"
  | "exceptionally_fast_shuttle"
  | "unusually_high_vertical"
  | "unusually_long_broad"
  | "grade_statistical_outlier"
  | "inconsistent_cross_test"
  | "potential_data_entry_error"
  | "inconsistent_units"
  | "attempt_discrepancy"
  | "invalid_or_rejected_measurement";

export type VerificationFlag = {
  code: VerificationFlagCode;
  test: string;
  reason: string;
};

export type ResolvedAward = {
  category: AwardCategory;
  categoryLabel: string;
  label: string;
  division: string | null;
  eventTitle: string | null;
  source: "structured" | "legacy_profile";
};

export type EliteBadge = {
  grade: AuditGrade;
  category: CoreTestSlug | "overall";
  categoryLabel: string;
  rank: number;
  valueDisplay: string;
};

export type AuditedAthlete = {
  athleteId: string;
  slug: string;
  fullName: string;
  combineNumber: string | null;
  age: number | null;
  grade: number | null;
  graduationClass: number | null;
  positions: string[];
  town: string | null;
  footballTeam: string | null;
  heightIn: number | null;
  weightLb: number | null;
  profileStatus: string;
  publicVisibility: boolean;
  profileUrl: string;

  // Best valid current results per core test
  fortyYardDash: number | null;
  shuttle5105: number | null;
  verticalJump: number | null;
  broadJump: number | null;
  testVerificationStatuses: Partial<Record<CoreTestSlug, "verified" | "unverified">>;

  // Derived sections
  awards: ResolvedAward[];
  existingRankings: { title: string; rank: number }[];
  eliteBadges: EliteBadge[];
  isMultiCategoryStandout: boolean;
  overallGradeRelativeScore: number | null;
  overallGradeRank: number | null;
  testPercentiles: Partial<Record<CoreTestSlug, number>>;

  verificationFlags: VerificationFlag[];
  missingCombineTests: CoreTestSlug[];
  recordedCombineTestCount: number;
  missingDataIssues: string[];
  hasMissingGrade: boolean;
  hasMissingPosition: boolean;
  hasInvalidOrIncompleteMeasurements: boolean;

  priorities: PriorityCode[];
  highestPriority: PriorityCode | null;
  selectionReasons: string[];
  testsRequiringReevaluation: string[];

  // Winter Combine scheduling (Dec 30-31, 2026) — never auto-assigns date
  scheduleDivision: ScheduleDivisionKey;
  scheduleDivisionLabel: string;
  sessionTimeBlock: string;
  invitationStatus: InvitationStatus;
  availabilityStatus: AvailabilityStatus;
  assignedDate: string | null; // null unless confirmed availability & explicitly assigned
  invitationNotes: string | null;
};

export type GradeEliteSummary = {
  grade: AuditGrade;
  gradeLabel: string;
  athleteCount: number;
  completeFourTestCount: number;
  top5FortyYard: { athleteId: string; rank: number; value: number }[];
  top5Shuttle: { athleteId: string; rank: number; value: number }[];
  top5Vertical: { athleteId: string; rank: number; value: number }[];
  top5Broad: { athleteId: string; rank: number; value: number }[];
  top10Overall: { athleteId: string; rank: number; compositeScore: number; zScoreAvg: number }[];
  multiCategoryStandouts: { athleteId: string; categories: string[] }[];
};

export type AuditSummary = {
  generatedAt: string;
  referenceDate: string;
  totalAthletes: number;
  masterInvitationCount: number;
  completeFourTestAthletes: number;
  partiallyMissingAthletes: number;
  completelyMissingAthletes: number;
  missingGradeCount: number;
  missingPositionCount: number;
  invalidOrIncompleteMeasurementCount: number;
  mvpAndAwardWinnerCount: number;
  elitePerformerCount: number;
  multiCategoryStandoutCount: number;
  rankingCandidateCount: number;
  verificationFlaggedCount: number;
  byGrade: {
    gradeKey: string;
    gradeLabel: string;
    total: number;
    complete4Tests: number;
    partiallyMissing: number;
    completelyMissing: number;
    eliteCount: number;
    mvpCount: number;
    verificationCount: number;
  }[];
  byDivision: {
    division: ScheduleDivisionKey;
    label: string;
    timeBlock: string;
    totalAthletes: number;
    selectedForInvite: number;
    availabilityConfirmed: number;
    dateAssigned: number;
    unconfirmedDate: number;
  }[];
  byPriority: {
    code: PriorityCode;
    label: string;
    count: number;
  }[];
  byAwardCategory: {
    category: AwardCategory;
    label: string;
    count: number;
  }[];
  byVerificationFlag: {
    code: VerificationFlagCode;
    label: string;
    count: number;
  }[];
};

export type AuditReport = {
  generatedAt: string;
  referenceDate: string;
  scoringMethodology: string;
  athletes: AuditedAthlete[];
  athletesById: Record<string, AuditedAthlete>;
  eliteByGrade: GradeEliteSummary[];
  mvpsAndAwardWinners: AuditedAthlete[];
  rankingCandidates: AuditedAthlete[];
  verificationCandidates: AuditedAthlete[];
  completelyMissingResults: AuditedAthlete[];
  partiallyMissingResults: AuditedAthlete[];
  masterPriorityList: AuditedAthlete[];
  summary: AuditSummary;
};
