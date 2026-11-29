import type { SupabaseClient } from "@supabase/supabase-js";
import { TURKEY_BOWL_SLUG } from "@/lib/events/turkey-bowl";
import { TURKEY_BOWL_CARD_SOURCE, type TurkeyBowlCard } from "@/lib/events/turkey-bowl-cards";

export type TurkeyBowlImportResult = {
  registrations: number;
  athletesCreated: number;
  athletesMatched: number;
  failed: number;
};

type AthleteHit = {
  id: string;
  height_in: number | null;
  weight_lb: number | null;
  current_grade: number | null;
  graduation_year: number | null;
  primary_position: string | null;
  secondary_position: string | null;
  team: string | null;
  town: string | null;
  state: string | null;
  athlete_private: { parent_email: string | null; parent_phone: string | null; internal_notes: string | null } | { parent_email: string | null; parent_phone: string | null; internal_notes: string | null }[] | null;
};

function privateRow(value: AthleteHit["athlete_private"]) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function like(value: string): string {
  return value.replace(/[%_\\]/g, "").slice(0, 80);
}

function answersFor(card: TurkeyBowlCard): Record<string, string> {
  const answers: Record<string, string> = {};
  const put = (key: string, value: string | number | null) => {
    if (value !== null && value !== "") answers[key] = String(value);
  };
  put("shirt_size", card.shirtSize);
  put("age", card.age);
  put("instagram", card.instagram);
  put("photo_url", card.photoUrl);
  put("address", card.address);
  put("raw_card", card.rawCard);
  put("payment_amount", card.paymentAmount);
  put("transaction_id", card.transactionId);
  put("warnings", card.warnings.join("; "));
  return answers;
}

function notesFor(card: TurkeyBowlCard): string {
  return [
    "Turkey Bowl 2026 player card",
    card.shirtSize ? `Shirt: ${card.shirtSize}` : null,
    card.age ? `Age: ${card.age}` : null,
    card.instagram ? `Instagram: ${card.instagram}` : null,
  ].filter(Boolean).join(". ");
}

export async function applyTurkeyBowlCards(supabase: SupabaseClient, cards: TurkeyBowlCard[]): Promise<TurkeyBowlImportResult> {
  const event = await supabase.from("events").select("id").eq("slug", TURKEY_BOWL_SLUG).maybeSingle();
  if (event.error || !event.data) throw new Error("The Turkey Bowl event is not in the database.");
  const eventId = event.data.id as string;
  const result: TurkeyBowlImportResult = { registrations: 0, athletesCreated: 0, athletesMatched: 0, failed: 0 };

  for (const card of cards) {
    try {
      await importOne(supabase, eventId, card, result);
    } catch (error) {
      result.failed += 1;
      console.error("[turkey-bowl-import]", card.submissionId, error instanceof Error ? error.message : "failed");
    }
  }

  await supabase.rpc("write_audit", {
    p_action: "import",
    p_entity_type: "event_registrations",
    p_entity_id: "turkey-bowl-2026",
    p_summary: `Imported Turkey Bowl player cards: ${result.registrations} registrations, ${result.athletesCreated} new athletes, ${result.athletesMatched} matched`,
    p_metadata: result,
  });
  return result;
}

async function importOne(supabase: SupabaseClient, eventId: string, card: TurkeyBowlCard, result: TurkeyBowlImportResult) {
  const existing = await supabase.from("event_registrations").select("id, athlete_id, payment_status, status, review_status").eq("jotform_submission_id", card.submissionId).maybeSingle();
  if (existing.error) throw existing.error;
  const current = existing.data as { id: string; athlete_id: string | null; payment_status: string; status: string; review_status: string } | null;
  const registration = {
    event_id: eventId,
    jotform_submission_id: card.submissionId,
    jotform_form_id: card.formId,
    participant_first_name: card.firstName.slice(0, 80),
    participant_last_name: card.lastName.slice(0, 80),
    graduation_year: card.graduationYear,
    grade: card.grade,
    position: card.positionRaw,
    team: card.team,
    parent_email: card.email,
    parent_phone: card.phone,
    answers: answersFor(card),
    payment_status: current?.payment_status === "verified" ? "verified" : "unverified",
    status: current?.status === "cancelled" ? "cancelled" : card.transactionId ? "confirmed" : "received",
    submitted_at: card.submittedOn ? `${card.submittedOn}T16:00:00.000Z` : null,
  };
  let registrationId = current?.id ?? null;
  let athleteId = current?.athlete_id ?? null;
  if (current) {
    const updated = await supabase.from("event_registrations").update(registration).eq("id", current.id);
    if (updated.error) throw updated.error;
  } else {
    const inserted = await supabase.from("event_registrations").insert({ ...registration, review_status: "needs_review" }).select("id").single();
    if (inserted.error || !inserted.data) throw inserted.error ?? new Error("Registration was not saved.");
    registrationId = inserted.data.id as string;
  }
  result.registrations += 1;

  if (!athleteId) {
    const mapped = await supabase.from("external_record_mappings").select("entity_id").eq("source_system", TURKEY_BOWL_CARD_SOURCE).eq("external_id", card.submissionId).maybeSingle();
    if (mapped.error) throw mapped.error;
    athleteId = (mapped.data?.entity_id as string | undefined) ?? null;
  }
  let athlete: AthleteHit | null = null;
  if (!athleteId && card.email) {
    const found = await supabase
      .from("athletes")
      .select("id, height_in, weight_lb, current_grade, graduation_year, primary_position, secondary_position, team, town, state, athlete_private(parent_email, parent_phone, internal_notes)")
      .ilike("first_name", like(card.firstName))
      .ilike("last_name", like(card.lastName));
    if (found.error) throw found.error;
    athlete = ((found.data ?? []) as AthleteHit[]).find((row) => privateRow(row.athlete_private)?.parent_email?.toLowerCase() === card.email) ?? null;
    athleteId = athlete?.id ?? null;
  }
  if (athleteId && !athlete) {
    const loaded = await supabase.from("athletes").select("id, height_in, weight_lb, current_grade, graduation_year, primary_position, secondary_position, team, town, state, athlete_private(parent_email, parent_phone, internal_notes)").eq("id", athleteId).maybeSingle();
    if (loaded.error) throw loaded.error;
    athlete = (loaded.data as AthleteHit | null) ?? null;
  }

  if (!athlete) {
    const inserted = await supabase.from("athletes").insert({
      first_name: card.firstName.slice(0, 80),
      last_name: card.lastName.slice(0, 80),
      current_grade: card.grade,
      graduation_year: card.graduationYear,
      primary_position: card.primaryPosition,
      secondary_position: card.secondaryPosition,
      team: card.team,
      town: card.town,
      state: card.state,
      height_in: card.heightIn,
      weight_lb: card.weightLb,
      profile_status: "draft",
      public_visibility: false,
      consent_status: "none",
    }).select("id").single();
    if (inserted.error || !inserted.data) throw inserted.error ?? new Error("Athlete was not saved.");
    athleteId = inserted.data.id as string;
    const priv = await supabase.from("athlete_private").insert({ athlete_id: athleteId, parent_email: card.email, parent_phone: card.phone, internal_notes: notesFor(card) });
    if (priv.error) throw priv.error;
    result.athletesCreated += 1;
  } else {
    athleteId = athlete.id;
    const patch: Record<string, string | number | null> = {};
    const fill = (key: keyof AthleteHit, value: string | number | null) => {
      if ((athlete?.[key] === null || athlete?.[key] === "") && value !== null) patch[key] = value;
    };
    fill("height_in", card.heightIn);
    fill("weight_lb", card.weightLb);
    fill("current_grade", card.grade);
    fill("graduation_year", card.graduationYear);
    fill("primary_position", card.primaryPosition);
    fill("secondary_position", card.secondaryPosition);
    fill("team", card.team);
    fill("town", card.town);
    fill("state", card.state);
    if (Object.keys(patch).length) {
      const updated = await supabase.from("athletes").update(patch).eq("id", athleteId);
      if (updated.error) throw updated.error;
    }
    const priv = privateRow(athlete.athlete_private);
    if (!priv) {
      const created = await supabase.from("athlete_private").insert({ athlete_id: athleteId, parent_email: card.email, parent_phone: card.phone, internal_notes: notesFor(card) });
      if (created.error) throw created.error;
    } else {
      const privatePatch: Record<string, string> = {};
      if (!priv.parent_email && card.email) privatePatch.parent_email = card.email;
      if (!priv.parent_phone && card.phone) privatePatch.parent_phone = card.phone;
      if (!priv.internal_notes) privatePatch.internal_notes = notesFor(card);
      if (Object.keys(privatePatch).length) {
        const updated = await supabase.from("athlete_private").update(privatePatch).eq("athlete_id", athleteId);
        if (updated.error) throw updated.error;
      }
    }
    result.athletesMatched += 1;
  }

  const linked = await supabase.from("event_registrations").update({ athlete_id: athleteId, review_status: current?.review_status === "ignored" ? "ignored" : "new_athlete" }).eq("id", registrationId);
  if (linked.error) throw linked.error;
  const participation = await supabase.from("event_participation").upsert({ event_id: eventId, athlete_id: athleteId, status: "registered", source: "import" }, { onConflict: "event_id,athlete_id", ignoreDuplicates: true });
  if (participation.error) throw participation.error;
  const mapping = await supabase.from("external_record_mappings").upsert({ entity_type: "athlete", entity_id: athleteId, source_system: TURKEY_BOWL_CARD_SOURCE, external_id: card.submissionId }, { onConflict: "entity_type,source_system,external_id", ignoreDuplicates: true });
  if (mapping.error) throw mapping.error;
}
