import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AuditAthleteInput,
  AuditAwardInput,
  AuditCombineResultInput,
  AuditInput,
  AuditInvitationInput,
  AuditRankingInput,
  AvailabilityStatus,
  AwardCategory,
  InvitationStatus,
} from "./types";

const PAGE_SIZE = 1000;
const MAX_PAGES = 100; // Up to 100,000 rows per table — never stops at page 1.

export async function fetchAllPaginated<T>(
  buildPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  pageSize = PAGE_SIZE,
): Promise<T[]> {
  const out: T[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await buildPage(from, to);
    if (error) throw new Error(error.message);
    const batch = data ?? [];
    out.push(...batch);
    if (batch.length < pageSize) break;
  }
  return out;
}

type RawAthlete = {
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
  height_in: number | string | null;
  weight_lb: number | string | null;
  awards: string[] | null;
  profile_status: string;
  public_visibility: boolean;
  athlete_private:
    | { birth_date: string | null; reported_age: number | null }
    | { birth_date: string | null; reported_age: number | null }[]
    | null;
};

type RawTestType = { id: string; slug: string; name: string; unit: string };
type RawEvent = { id: string; slug: string; title: string };
type RawResult = {
  id: string;
  athlete_id: string;
  event_id: string;
  test_type_id: string;
  value: number | string;
  unit: string;
  attempt_number: number;
  protocol: string;
  tested_on: string | null;
  verification_status: "unverified" | "verified" | "rejected";
  raw_input: string | null;
  notes: string | null;
};
type RawAward = {
  id: string;
  athlete_id: string;
  event_id: string | null;
  award_category: AwardCategory;
  award_label: string;
  division: string | null;
  awarded_on: string | null;
  notes: string | null;
};
type RawRanking = { id: string; title: string; status: string };
type RawRankingEntry = { athlete_id: string; ranking_id: string; rank: number };
type RawInvitation = {
  athlete_id: string;
  invitation_status: InvitationStatus;
  availability_status: AvailabilityStatus;
  assigned_date: string | null;
  notes: string | null;
};

/**
 * Paginates and loads EVERY athlete and associated combine/award/ranking/invitation record
 * from Supabase using the authenticated admin/staff session (RLS enforced in Postgres).
 */
export async function loadAuditInput(supabase: SupabaseClient, siteOrigin: string): Promise<AuditInput> {
  const [rawAthletes, rawTestTypes, rawEvents, rawResults, rawAwards, rawRankings, rawRankingEntries, rawInvitations] =
    await Promise.all([
      fetchAllPaginated<RawAthlete>(
        (from, to) =>
          supabase
            .from("athletes")
            .select(
              "id, slug, first_name, last_name, display_name, combine_number, graduation_year, current_grade, primary_position, secondary_position, team, town, state, height_in, weight_lb, awards, profile_status, public_visibility, athlete_private(birth_date, reported_age)",
            )
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawAthlete[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawTestType>(
        (from, to) =>
          supabase
            .from("combine_test_types")
            .select("id, slug, name, unit")
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawTestType[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawEvent>(
        (from, to) =>
          supabase
            .from("events")
            .select("id, slug, title")
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawEvent[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawResult>(
        (from, to) =>
          supabase
            .from("combine_results")
            .select("id, athlete_id, event_id, test_type_id, value, unit, attempt_number, protocol, tested_on, verification_status, raw_input, notes")
            .eq("is_current", true)
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawResult[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawAward>(
        (from, to) =>
          supabase
            .from("athlete_awards")
            .select("id, athlete_id, event_id, award_category, award_label, division, awarded_on, notes")
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawAward[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawRanking>(
        (from, to) =>
          supabase
            .from("rankings")
            .select("id, title, status")
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawRanking[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawRankingEntry>(
        (from, to) =>
          supabase
            .from("ranking_entries")
            .select("athlete_id, ranking_id, rank")
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawRankingEntry[] | null; error: { message: string } | null }>,
      ),
      fetchAllPaginated<RawInvitation>(
        (from, to) =>
          supabase
            .from("winter_combine_invitations")
            .select("athlete_id, invitation_status, availability_status, assigned_date, notes")
            .order("id")
            .range(from, to) as unknown as PromiseLike<{ data: RawInvitation[] | null; error: { message: string } | null }>,
      ),
    ]);

  const testTypeById = new Map(rawTestTypes.map((t) => [t.id, t]));
  const eventById = new Map(rawEvents.map((e) => [e.id, e]));
  const rankingById = new Map(rawRankings.map((r) => [r.id, r]));

  const athletes: AuditAthleteInput[] = rawAthletes.map((a) => {
    const priv = Array.isArray(a.athlete_private) ? a.athlete_private[0] : a.athlete_private;
    return {
      id: a.id,
      slug: a.slug,
      first_name: a.first_name,
      last_name: a.last_name,
      display_name: a.display_name,
      combine_number: a.combine_number,
      graduation_year: a.graduation_year,
      current_grade: a.current_grade,
      primary_position: a.primary_position,
      secondary_position: a.secondary_position,
      team: a.team,
      town: a.town,
      state: a.state,
      height_in: a.height_in !== null && a.height_in !== "" ? Number(a.height_in) : null,
      weight_lb: a.weight_lb !== null && a.weight_lb !== "" ? Number(a.weight_lb) : null,
      awards: a.awards ?? [],
      profile_status: a.profile_status,
      public_visibility: a.public_visibility,
      birth_date: priv?.birth_date ?? null,
      reported_age: priv?.reported_age ?? null,
    };
  });

  const results: AuditCombineResultInput[] = rawResults.map((r) => {
    const tt = testTypeById.get(r.test_type_id);
    const ev = eventById.get(r.event_id);
    return {
      id: r.id,
      athlete_id: r.athlete_id,
      event_id: r.event_id,
      event_title: ev?.title ?? null,
      event_slug: ev?.slug ?? null,
      test_slug: tt?.slug ?? "unknown",
      test_name: tt?.name ?? "Unknown Test",
      value: Number(r.value),
      unit: r.unit,
      expected_unit: tt?.unit ?? r.unit,
      attempt_number: r.attempt_number,
      protocol: r.protocol,
      tested_on: r.tested_on,
      verification_status: r.verification_status,
      raw_input: r.raw_input,
      notes: r.notes,
    };
  });

  const awards: AuditAwardInput[] = rawAwards.map((aw) => ({
    id: aw.id,
    athlete_id: aw.athlete_id,
    event_id: aw.event_id,
    event_title: aw.event_id ? (eventById.get(aw.event_id)?.title ?? null) : null,
    award_category: aw.award_category,
    award_label: aw.award_label,
    division: aw.division,
    awarded_on: aw.awarded_on,
    notes: aw.notes,
  }));

  const rankings: AuditRankingInput[] = rawRankingEntries
    .map((re) => {
      const rk = rankingById.get(re.ranking_id);
      if (!rk) return null;
      return {
        athlete_id: re.athlete_id,
        ranking_id: re.ranking_id,
        ranking_title: rk.title,
        rank: re.rank,
        status: rk.status,
      };
    })
    .filter((x): x is AuditRankingInput => x !== null);

  const invitations: AuditInvitationInput[] = rawInvitations.map((inv) => ({
    athlete_id: inv.athlete_id,
    invitation_status: inv.invitation_status,
    availability_status: inv.availability_status,
    assigned_date: inv.assigned_date,
    notes: inv.notes,
  }));

  return { athletes, results, awards, rankings, invitations, siteOrigin };
}
