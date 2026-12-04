import { athleteName, formatHeight, formatMeasurement, parseDateOnly } from "@/lib/format";
import {
  AUDIT_GRADES,
  AWARD_CATEGORIES,
  AWARD_CATEGORY_LABELS,
  classifyAwardText,
  CORE_TEST_META,
  CORE_TEST_SLUGS,
  divisionForGrade,
  GRADE_VERIFICATION_THRESHOLDS,
  gradeLabel,
  PRIORITY_DEFINITIONS,
  PRIORITY_ORDER,
  SCHEDULE_DIVISION_ORDER,
  SCHEDULE_DIVISIONS,
  SCORING_METHODOLOGY,
  VERIFICATION_FLAG_LABELS,
} from "./constants";
import type {
  AuditAthleteInput,
  AuditCombineResultInput,
  AuditedAthlete,
  AuditGrade,
  AuditInput,
  AuditReport,
  AuditSummary,
  AwardCategory,
  CoreTestSlug,
  GradeEliteSummary,
  PriorityCode,
  ResolvedAward,
  VerificationFlag,
  VerificationFlagCode,
} from "./types";

const UNIT_MISMATCH_PATTERN = /\b(cm|centimeter|centimeters|m|meter|meters|yd|yds|yard|yards|min|mins|minute|minutes)\b/i;
const FEET_ONLY_DECIMAL_PATTERN = /^\d+(?:\.\d+)?\s*(?:ft|feet|')$/i;

function isAuditGrade(grade: number | null): grade is AuditGrade {
  return grade !== null && Number.isInteger(grade) && grade >= 2 && grade <= 9;
}

export function computeAgeYears(birthDate: string | null, reportedAge: number | null, referenceDate: string): number | null {
  if (birthDate) {
    const b = parseDateOnly(birthDate);
    const r = parseDateOnly(referenceDate);
    if (b && r) {
      let age = r.y - b.y;
      if (r.m < b.m || (r.m === b.m && r.d < b.d)) age -= 1;
      if (age >= 4 && age <= 25) return age;
    }
  }
  if (reportedAge !== null && Number.isInteger(reportedAge) && reportedAge >= 4 && reportedAge <= 25) {
    return reportedAge;
  }
  return null;
}

function isBetterValue(a: number, b: number, slug: CoreTestSlug): boolean {
  return CORE_TEST_META[slug].direction === "lower_is_better" ? a < b : a > b;
}

export function formatCoreTestValue(slug: CoreTestSlug, value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "Missing";
  const meta = CORE_TEST_META[slug];
  if (slug === "broad_jump") {
    const rounded = Math.round(value * 10) / 10;
    const ftIn = formatHeight(rounded);
    const inchesText = Number.isInteger(rounded) ? `${rounded}"` : `${rounded.toFixed(1)}"`;
    return ftIn ? `${inchesText} (${ftIn})` : inchesText;
  }
  return formatMeasurement(value, meta.unit, meta.decimals);
}

function computeMidRankPercentiles(
  entries: { athleteId: string; value: number }[],
  slug: CoreTestSlug,
): { percentiles: Map<string, number>; zScores: Map<string, number>; mean: number; stdDev: number } {
  const percentiles = new Map<string, number>();
  const zScores = new Map<string, number>();
  const n = entries.length;
  if (n === 0) return { percentiles, zScores, mean: 0, stdDev: 0 };

  const direction = CORE_TEST_META[slug].direction;
  const mean = entries.reduce((sum, e) => sum + e.value, 0) / n;
  const variance = entries.reduce((sum, e) => sum + (e.value - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);

  for (const e of entries) {
    if (n === 1) {
      percentiles.set(e.athleteId, 100);
      zScores.set(e.athleteId, 0);
      continue;
    }
    let worse = 0;
    let tied = 0;
    for (const o of entries) {
      if (o.athleteId === e.athleteId) continue;
      if (o.value === e.value) tied += 1;
      else if (direction === "lower_is_better" ? o.value > e.value : o.value < e.value) worse += 1;
    }
    const pct = ((worse + 0.5 * tied) / (n - 1)) * 100;
    percentiles.set(e.athleteId, Math.round(pct * 10) / 10);

    if (stdDev > 0) {
      const rawZ = (e.value - mean) / stdDev;
      // Positive z-score always means BETTER than grade mean
      zScores.set(e.athleteId, direction === "lower_is_better" ? -rawZ : rawZ);
    } else {
      zScores.set(e.athleteId, 0);
    }
  }

  return { percentiles, zScores, mean, stdDev };
}

function rankTopN<T extends { athleteId: string; value: number }>(
  entries: T[],
  slug: CoreTestSlug,
  limit: number,
  nameById: Map<string, string>,
): { athleteId: string; rank: number; value: number }[] {
  const dir = CORE_TEST_META[slug].direction;
  const sorted = [...entries].sort((a, b) => {
    if (a.value !== b.value) return dir === "lower_is_better" ? a.value - b.value : b.value - a.value;
    return (nameById.get(a.athleteId) ?? "").localeCompare(nameById.get(b.athleteId) ?? "");
  });
  const out: { athleteId: string; rank: number; value: number }[] = [];
  let prevVal: number | null = null;
  let currentRank = 0;
  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    if (prevVal === null || item.value !== prevVal) {
      currentRank = i + 1;
      prevVal = item.value;
    }
    if (currentRank > limit) break;
    out.push({ athleteId: item.athleteId, rank: currentRank, value: item.value });
  }
  return out;
}

function buildProfileUrl(athlete: AuditAthleteInput, siteOrigin: string): string {
  const origin = siteOrigin.replace(/\/+$/, "");
  if (athlete.public_visibility && athlete.profile_status === "approved") {
    return `${origin}/athletes/${athlete.slug}`;
  }
  return `${origin}/admin/athletes/${athlete.id}`;
}

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function priorityRank(code: PriorityCode | null): number {
  return code ? PRIORITY_DEFINITIONS[code].rank : 99;
}

/**
 * Pure, read-only Winter Combine evaluation & data audit engine.
 * Evaluates EVERY athlete in `input.athletes` without mutating or deleting stored results,
 * without fabricating missing values, and without auto-assigning Dec 30 vs Dec 31.
 */
export function runCombineAudit(input: AuditInput): AuditReport {
  const generatedAt = new Date().toISOString();
  const referenceDate = input.referenceDate ?? "2026-12-30";
  const siteOrigin = (input.siteOrigin ?? "https://22nextgen.com").replace(/\/+$/, "");

  const resultsByAthlete = new Map<string, AuditCombineResultInput[]>();
  for (const r of input.results) {
    const arr = resultsByAthlete.get(r.athlete_id) ?? [];
    arr.push(r);
    resultsByAthlete.set(r.athlete_id, arr);
  }

  const awardsByAthlete = new Map<string, ResolvedAward[]>();
  for (const a of input.awards) {
    const list = awardsByAthlete.get(a.athlete_id) ?? [];
    list.push({
      category: a.award_category,
      categoryLabel: AWARD_CATEGORY_LABELS[a.award_category] ?? "Other Award",
      label: a.award_label.trim(),
      division: a.division,
      eventTitle: a.event_title,
      source: "structured",
    });
    awardsByAthlete.set(a.athlete_id, list);
  }

  const rankingsByAthlete = new Map<string, { title: string; rank: number }[]>();
  for (const rk of input.rankings) {
    const list = rankingsByAthlete.get(rk.athlete_id) ?? [];
    list.push({ title: rk.ranking_title, rank: rk.rank });
    rankingsByAthlete.set(rk.athlete_id, list);
  }

  const invitationByAthlete = new Map((input.invitations ?? []).map((inv) => [inv.athlete_id, inv]));

  const nameById = new Map<string, string>();
  const auditedMap = new Map<string, AuditedAthlete>();

  // Step 1: Build base athlete audit records, resolve best core test results, awards, missing data, and unit/bound verification flags.
  for (const athlete of input.athletes) {
    const fullName = athleteName(athlete);
    nameById.set(athlete.id, fullName);

    const athleteResults = resultsByAthlete.get(athlete.id) ?? [];
    const coreResultsBySlug: Record<CoreTestSlug, AuditCombineResultInput[]> = {
      forty_yard_dash: [],
      shuttle_5_10_5: [],
      vertical_jump: [],
      broad_jump: [],
    };
    const rejectedOrInvalidResults: AuditCombineResultInput[] = [];
    const verificationFlags: VerificationFlag[] = [];
    const testsToReevaluate: string[] = [];

    for (const r of athleteResults) {
      const isCore = (CORE_TEST_SLUGS as readonly string[]).includes(r.test_slug);
      const testLabel = isCore ? CORE_TEST_META[r.test_slug as CoreTestSlug].name : r.test_name;

      // Check rejected or non-positive values
      if (r.verification_status === "rejected" || !Number.isFinite(r.value) || r.value <= 0) {
        rejectedOrInvalidResults.push(r);
        verificationFlags.push({
          code: "invalid_or_rejected_measurement",
          test: testLabel,
          reason:
            r.verification_status === "rejected"
              ? `${testLabel} result (${r.value}${r.unit}) was marked rejected and requires re-testing.`
              : `${testLabel} has an invalid measurement (${String(r.value)}) and requires re-testing.`,
        });
        testsToReevaluate.push(testLabel);
        continue;
      }

      // Check unit consistency (stored unit vs canonical test unit, or raw_input / notes with foreign units)
      const expectedUnit = r.expected_unit || (isCore ? CORE_TEST_META[r.test_slug as CoreTestSlug].unit : r.unit);
      if (r.unit.trim().toLowerCase() !== expectedUnit.trim().toLowerCase()) {
        verificationFlags.push({
          code: "inconsistent_units",
          test: testLabel,
          reason: `${testLabel} recorded with unit "${r.unit}" instead of expected "${expectedUnit}" (value: ${r.value}).`,
        });
        testsToReevaluate.push(testLabel);
      }
      const rawNote = [r.raw_input ?? "", r.notes ?? ""].join(" ").trim();
      if (rawNote && (UNIT_MISMATCH_PATTERN.test(rawNote) || (expectedUnit === "in" && r.raw_input && FEET_ONLY_DECIMAL_PATTERN.test(r.raw_input.trim())))) {
        verificationFlags.push({
          code: "inconsistent_units",
          test: testLabel,
          reason: `${testLabel} original input/note ("${(r.raw_input ?? r.notes ?? "").trim()}") indicates a non-standard or inconsistent measurement unit.`,
        });
        testsToReevaluate.push(testLabel);
      }

      if (isCore) {
        coreResultsBySlug[r.test_slug as CoreTestSlug].push(r);
      }
    }

    // Best result per core test + attempt discrepancy & threshold verification
    const bestValue: Record<CoreTestSlug, number | null> = {
      forty_yard_dash: null,
      shuttle_5_10_5: null,
      vertical_jump: null,
      broad_jump: null,
    };
    const bestVerificationStatus: Partial<Record<CoreTestSlug, "verified" | "unverified">> = {};

    for (const slug of CORE_TEST_SLUGS) {
      const list = coreResultsBySlug[slug];
      if (list.length === 0) continue;

      let best = list[0];
      let minVal = list[0].value;
      let maxVal = list[0].value;
      for (const item of list) {
        if (item.value < minVal) minVal = item.value;
        if (item.value > maxVal) maxVal = item.value;
        if (isBetterValue(item.value, best.value, slug)) best = item;
      }
      bestValue[slug] = best.value;
      bestVerificationStatus[slug] = best.verification_status === "verified" ? "verified" : "unverified";

      const meta = CORE_TEST_META[slug];
      const thresholds = GRADE_VERIFICATION_THRESHOLDS[slug];

      // Attempt discrepancy across multiple attempts
      if (list.length > 1 && maxVal - minVal > thresholds.maxAttemptSpread) {
        verificationFlags.push({
          code: "attempt_discrepancy",
          test: meta.name,
          reason: `${meta.name} varies by ${(maxVal - minVal).toFixed(meta.decimals)}${meta.unit} across recorded attempts (${minVal}${meta.unit} to ${maxVal}${meta.unit}); verify accurate timing/measurement.`,
        });
        testsToReevaluate.push(meta.name);
      }

      // Grade-aware exceptional performance check
      const cutoff = isAuditGrade(athlete.current_grade)
        ? thresholds.exceptionalByGrade[athlete.current_grade]
        : thresholds.exceptionalUnknownGrade;
      const gradeDesc = isAuditGrade(athlete.current_grade) ? gradeLabel(athlete.current_grade) : "unlisted grade";

      if (slug === "forty_yard_dash" && best.value < cutoff) {
        verificationFlags.push({
          code: "exceptionally_fast_40",
          test: meta.name,
          reason: `40-Yard Dash of ${best.value.toFixed(2)}s is exceptionally fast for ${gradeDesc} (verification cutoff < ${cutoff.toFixed(2)}s).`,
        });
        testsToReevaluate.push(meta.name);
      } else if (slug === "shuttle_5_10_5" && best.value < cutoff) {
        verificationFlags.push({
          code: "exceptionally_fast_shuttle",
          test: meta.name,
          reason: `5-10-5 Shuttle of ${best.value.toFixed(2)}s is exceptionally fast for ${gradeDesc} (verification cutoff < ${cutoff.toFixed(2)}s).`,
        });
        testsToReevaluate.push(meta.name);
      } else if (slug === "vertical_jump" && best.value > cutoff) {
        verificationFlags.push({
          code: "unusually_high_vertical",
          test: meta.name,
          reason: `Vertical Jump of ${best.value.toFixed(1)}" is unusually high for ${gradeDesc} (verification cutoff > ${cutoff}").`,
        });
        testsToReevaluate.push(meta.name);
      } else if (slug === "broad_jump" && best.value > cutoff) {
        verificationFlags.push({
          code: "unusually_long_broad",
          test: meta.name,
          reason: `Broad Jump of ${formatCoreTestValue("broad_jump", best.value)} is unusually long for ${gradeDesc} (verification cutoff > ${cutoff}").`,
        });
        testsToReevaluate.push(meta.name);
      }

      // Hard data-entry / unit confusion bounds
      if (best.value < thresholds.hardMin || best.value > thresholds.hardMax) {
        const hint =
          slug === "broad_jump" && best.value < thresholds.hardMin
            ? " (possible feet recorded instead of inches or data-entry error)"
            : slug === "vertical_jump" && best.value > thresholds.hardMax
              ? " (possible broad jump or centimeters entered in vertical jump column)"
              : " (potential timing, measurement, or data-entry error)";
        verificationFlags.push({
          code: "potential_data_entry_error",
          test: meta.name,
          reason: `${meta.name} of ${formatCoreTestValue(slug, best.value)} is outside expected youth range (${thresholds.hardMin}–${thresholds.hardMax}${meta.unit})${hint}.`,
        });
        testsToReevaluate.push(meta.name);
      }
    }

    // Biomechanical / direct cross-test anomaly checks (works even in small cohorts)
    if (bestValue.forty_yard_dash !== null && bestValue.shuttle_5_10_5 !== null) {
      const diff = bestValue.shuttle_5_10_5 - bestValue.forty_yard_dash;
      if (diff > 1.5) {
        verificationFlags.push({
          code: "inconsistent_cross_test",
          test: "40-Yard Dash / 5-10-5 Shuttle",
          reason: `40-Yard Dash (${bestValue.forty_yard_dash.toFixed(2)}s) is ${diff.toFixed(2)}s faster than 5-10-5 Shuttle (${bestValue.shuttle_5_10_5.toFixed(2)}s); verify both times.`,
        });
        testsToReevaluate.push("40-Yard Dash", "5-10-5 Shuttle");
      } else if (bestValue.forty_yard_dash - bestValue.shuttle_5_10_5 > 2.5) {
        verificationFlags.push({
          code: "inconsistent_cross_test",
          test: "40-Yard Dash / 5-10-5 Shuttle",
          reason: `5-10-5 Shuttle (${bestValue.shuttle_5_10_5.toFixed(2)}s) is unusually fast relative to 40-Yard Dash (${bestValue.forty_yard_dash.toFixed(2)}s); verify both times.`,
        });
        testsToReevaluate.push("40-Yard Dash", "5-10-5 Shuttle");
      }
    }
    if (bestValue.vertical_jump !== null && bestValue.broad_jump !== null && bestValue.vertical_jump >= bestValue.broad_jump * 0.45) {
      verificationFlags.push({
        code: "inconsistent_cross_test",
        test: "Vertical Jump / Broad Jump",
        reason: `Vertical Jump (${bestValue.vertical_jump.toFixed(1)}") is unusually high relative to Broad Jump (${formatCoreTestValue("broad_jump", bestValue.broad_jump)}); verify jump units and entries.`,
      });
      testsToReevaluate.push("Vertical Jump", "Broad Jump");
    }

    // Resolve awards: structured athlete_awards + any legacy profile awards not already present
    const resolvedAwards: ResolvedAward[] = [...(awardsByAthlete.get(athlete.id) ?? [])];
    const existingAwardLabels = new Set(resolvedAwards.map((a) => a.label.toLowerCase()));
    for (const rawAward of athlete.awards ?? []) {
      const clean = rawAward.trim();
      if (!clean || existingAwardLabels.has(clean.toLowerCase())) continue;
      existingAwardLabels.add(clean.toLowerCase());
      const cat = classifyAwardText(clean);
      resolvedAwards.push({
        category: cat,
        categoryLabel: AWARD_CATEGORY_LABELS[cat],
        label: clean,
        division: null,
        eventTitle: null,
        source: "legacy_profile",
      });
    }

    // Missing data checks (Section 4)
    const missingCombineTests = CORE_TEST_SLUGS.filter((slug) => bestValue[slug] === null);
    const recordedCombineTestCount = CORE_TEST_SLUGS.length - missingCombineTests.length;
    const positions = [athlete.primary_position, athlete.secondary_position].filter((p): p is string => Boolean(p && p.trim()));
    const hasMissingGrade = athlete.current_grade === null;
    const hasMissingPosition = positions.length === 0;

    const missingDataIssues: string[] = [];
    if (recordedCombineTestCount === 0) {
      missingDataIssues.push("No combine results recorded (missing all 4 tests)");
    } else if (missingCombineTests.length > 0) {
      missingDataIssues.push(
        `Missing ${missingCombineTests.length} combine test(s): ${missingCombineTests.map((s) => CORE_TEST_META[s].name).join(", ")}`,
      );
    }
    if (hasMissingGrade) missingDataIssues.push("Missing grade");
    if (hasMissingPosition) missingDataIssues.push("Missing position");

    let hasInvalidOrIncompleteMeasurements = false;
    if (athlete.height_in === null || athlete.height_in < 30 || athlete.height_in > 96) {
      hasInvalidOrIncompleteMeasurements = true;
      missingDataIssues.push(athlete.height_in === null ? "Missing height" : `Invalid height (${athlete.height_in}")`);
    }
    if (athlete.weight_lb === null || athlete.weight_lb < 30 || athlete.weight_lb > 450) {
      hasInvalidOrIncompleteMeasurements = true;
      missingDataIssues.push(athlete.weight_lb === null ? "Missing weight" : `Invalid weight (${athlete.weight_lb} lb)`);
    }
    if (rejectedOrInvalidResults.length > 0) {
      hasInvalidOrIncompleteMeasurements = true;
      missingDataIssues.push(`${rejectedOrInvalidResults.length} invalid or rejected combine measurement(s)`);
    }

    for (const slug of missingCombineTests) {
      testsToReevaluate.push(`${CORE_TEST_META[slug].name} (missing)`);
    }

    const divKey = divisionForGrade(athlete.current_grade);
    const divMeta = SCHEDULE_DIVISIONS[divKey];
    const inv = invitationByAthlete.get(athlete.id);
    // Strict rule: never auto-assign Dec 30 vs Dec 31; only preserve an explicitly saved assigned_date when availability is confirmed.
    const availabilityStatus = inv?.availability_status ?? "unconfirmed";
    const assignedDate =
      inv?.assigned_date && ["dec_30", "dec_31", "either"].includes(availabilityStatus) ? inv.assigned_date : null;

    const existingRankings = (rankingsByAthlete.get(athlete.id) ?? []).sort((a, b) => a.rank - b.rank);

    const record: AuditedAthlete = {
      athleteId: athlete.id,
      slug: athlete.slug,
      fullName,
      combineNumber: athlete.combine_number?.trim() || null,
      age: computeAgeYears(athlete.birth_date, athlete.reported_age, referenceDate),
      grade: athlete.current_grade,
      graduationClass: athlete.graduation_year,
      positions,
      town: athlete.town?.trim() || null,
      footballTeam: athlete.team?.trim() || null,
      heightIn: athlete.height_in !== null && Number.isFinite(Number(athlete.height_in)) ? Number(athlete.height_in) : null,
      weightLb: athlete.weight_lb !== null && Number.isFinite(Number(athlete.weight_lb)) ? Number(athlete.weight_lb) : null,
      profileStatus: athlete.profile_status,
      publicVisibility: athlete.public_visibility,
      profileUrl: buildProfileUrl(athlete, siteOrigin),

      fortyYardDash: bestValue.forty_yard_dash,
      shuttle5105: bestValue.shuttle_5_10_5,
      verticalJump: bestValue.vertical_jump,
      broadJump: bestValue.broad_jump,
      testVerificationStatuses: bestVerificationStatus,

      awards: resolvedAwards,
      existingRankings,
      eliteBadges: [],
      isMultiCategoryStandout: false,
      overallGradeRelativeScore: null,
      overallGradeRank: null,
      testPercentiles: {},

      verificationFlags,
      missingCombineTests,
      recordedCombineTestCount,
      missingDataIssues,
      hasMissingGrade,
      hasMissingPosition,
      hasInvalidOrIncompleteMeasurements,

      priorities: [],
      highestPriority: null,
      selectionReasons: [],
      testsRequiringReevaluation: dedupeStrings(testsToReevaluate),

      scheduleDivision: divKey,
      scheduleDivisionLabel: divMeta.label,
      sessionTimeBlock: divMeta.timeBlock,
      invitationStatus: inv?.invitation_status ?? "pending",
      availabilityStatus,
      assignedDate,
      invitationNotes: inv?.notes ?? null,
    };

    auditedMap.set(athlete.id, record);
  }

  // Step 2: Section 1 — Grade-by-grade (2nd through 9th) Elite Performers, Composite Scoring, Statistical Outliers & Cross-Test Inconsistency
  const eliteByGrade: GradeEliteSummary[] = [];

  for (const grade of AUDIT_GRADES) {
    const cohort = [...auditedMap.values()].filter((a) => a.grade === grade);
    const byTestEntries: Record<CoreTestSlug, { athleteId: string; value: number }[]> = {
      forty_yard_dash: [],
      shuttle_5_10_5: [],
      vertical_jump: [],
      broad_jump: [],
    };

    for (const a of cohort) {
      if (a.fortyYardDash !== null) byTestEntries.forty_yard_dash.push({ athleteId: a.athleteId, value: a.fortyYardDash });
      if (a.shuttle5105 !== null) byTestEntries.shuttle_5_10_5.push({ athleteId: a.athleteId, value: a.shuttle5105 });
      if (a.verticalJump !== null) byTestEntries.vertical_jump.push({ athleteId: a.athleteId, value: a.verticalJump });
      if (a.broadJump !== null) byTestEntries.broad_jump.push({ athleteId: a.athleteId, value: a.broadJump });
    }

    // Compute grade-relative percentiles & z-scores per test
    const statsByTest: Record<CoreTestSlug, ReturnType<typeof computeMidRankPercentiles>> = {
      forty_yard_dash: computeMidRankPercentiles(byTestEntries.forty_yard_dash, "forty_yard_dash"),
      shuttle_5_10_5: computeMidRankPercentiles(byTestEntries.shuttle_5_10_5, "shuttle_5_10_5"),
      vertical_jump: computeMidRankPercentiles(byTestEntries.vertical_jump, "vertical_jump"),
      broad_jump: computeMidRankPercentiles(byTestEntries.broad_jump, "broad_jump"),
    };

    for (const a of cohort) {
      for (const slug of CORE_TEST_SLUGS) {
        const pct = statsByTest[slug].percentiles.get(a.athleteId);
        if (pct !== undefined) a.testPercentiles[slug] = pct;

        // Statistical outlier detection within grade (cohort >= 5 and z > 2.5 SD better than mean)
        const z = statsByTest[slug].zScores.get(a.athleteId);
        if (byTestEntries[slug].length >= 5 && z !== undefined && z >= 2.5) {
          const meta = CORE_TEST_META[slug];
          const val =
            slug === "forty_yard_dash"
              ? a.fortyYardDash
              : slug === "shuttle_5_10_5"
                ? a.shuttle5105
                : slug === "vertical_jump"
                  ? a.verticalJump
                  : a.broadJump;
          a.verificationFlags.push({
            code: "grade_statistical_outlier",
            test: meta.name,
            reason: `${meta.name} (${formatCoreTestValue(slug, val)}) is ${z.toFixed(1)} SD better than the ${gradeLabel(grade)} average (${statsByTest[slug].mean.toFixed(meta.decimals)}${meta.unit}).`,
          });
          a.testsRequiringReevaluation = dedupeStrings([...a.testsRequiringReevaluation, meta.name]);
        }
      }

      // Cross-test percentile inconsistency check (requires >= 2 tests with cohort size >= 3)
      const eligibleTests = CORE_TEST_SLUGS.filter(
        (slug) => a.testPercentiles[slug] !== undefined && byTestEntries[slug].length >= 3,
      );
      if (eligibleTests.length >= 2) {
        let bestSlug = eligibleTests[0];
        let worstSlug = eligibleTests[0];
        for (const slug of eligibleTests) {
          if ((a.testPercentiles[slug] ?? 0) > (a.testPercentiles[bestSlug] ?? 0)) bestSlug = slug;
          if ((a.testPercentiles[slug] ?? 0) < (a.testPercentiles[worstSlug] ?? 0)) worstSlug = slug;
        }
        const spread = (a.testPercentiles[bestSlug] ?? 0) - (a.testPercentiles[worstSlug] ?? 0);
        if (spread >= 60) {
          const bestMeta = CORE_TEST_META[bestSlug];
          const worstMeta = CORE_TEST_META[worstSlug];
          a.verificationFlags.push({
            code: "inconsistent_cross_test",
            test: `${bestMeta.name} / ${worstMeta.name}`,
            reason: `Large performance gap within ${gradeLabel(grade)}: ${bestMeta.name} (${Math.round(a.testPercentiles[bestSlug] ?? 0)}th pct) vs ${worstMeta.name} (${Math.round(a.testPercentiles[worstSlug] ?? 0)}th pct).`,
          });
          a.testsRequiringReevaluation = dedupeStrings([
            ...a.testsRequiringReevaluation,
            bestMeta.name,
            worstMeta.name,
          ]);
        }
      }
    }

    // Top 5 per individual test
    const top5FortyYard = rankTopN(byTestEntries.forty_yard_dash, "forty_yard_dash", 5, nameById);
    const top5Shuttle = rankTopN(byTestEntries.shuttle_5_10_5, "shuttle_5_10_5", 5, nameById);
    const top5Vertical = rankTopN(byTestEntries.vertical_jump, "vertical_jump", 5, nameById);
    const top5Broad = rankTopN(byTestEntries.broad_jump, "broad_jump", 5, nameById);

    const addTestBadges = (list: { athleteId: string; rank: number; value: number }[], slug: CoreTestSlug) => {
      const meta = CORE_TEST_META[slug];
      for (const item of list) {
        const a = auditedMap.get(item.athleteId);
        if (!a) continue;
        a.eliteBadges.push({
          grade,
          category: slug,
          categoryLabel: meta.name,
          rank: item.rank,
          valueDisplay: formatCoreTestValue(slug, item.value),
        });
      }
    };

    addTestBadges(top5FortyYard, "forty_yard_dash");
    addTestBadges(top5Shuttle, "shuttle_5_10_5");
    addTestBadges(top5Vertical, "vertical_jump");
    addTestBadges(top5Broad, "broad_jump");

    // Top 10 overall combine performers (all 4 tests required — no fabricated values)
    const completeAthletes = cohort.filter((a) => a.recordedCombineTestCount === 4);
    const overallScored = completeAthletes.map((a) => {
      const pctSum = CORE_TEST_SLUGS.reduce((sum, slug) => sum + (a.testPercentiles[slug] ?? 0), 0);
      const compositeScore = Math.round((pctSum / 4) * 10) / 10;
      const zSum = CORE_TEST_SLUGS.reduce((sum, slug) => sum + (statsByTest[slug].zScores.get(a.athleteId) ?? 0), 0);
      const zScoreAvg = Math.round((zSum / 4) * 100) / 100;
      a.overallGradeRelativeScore = compositeScore;
      return { athleteId: a.athleteId, compositeScore, zScoreAvg };
    });

    overallScored.sort((a, b) => {
      if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
      if (b.zScoreAvg !== a.zScoreAvg) return b.zScoreAvg - a.zScoreAvg;
      return (nameById.get(a.athleteId) ?? "").localeCompare(nameById.get(b.athleteId) ?? "");
    });

    const top10Overall: { athleteId: string; rank: number; compositeScore: number; zScoreAvg: number }[] = [];
    let prevScore: number | null = null;
    let prevZ: number | null = null;
    let currentRank = 0;
    for (let i = 0; i < overallScored.length; i++) {
      const item = overallScored[i];
      if (prevScore === null || item.compositeScore !== prevScore || item.zScoreAvg !== prevZ) {
        currentRank = i + 1;
        prevScore = item.compositeScore;
        prevZ = item.zScoreAvg;
      }
      const athlete = auditedMap.get(item.athleteId);
      if (athlete) athlete.overallGradeRank = currentRank;
      if (currentRank <= 10) {
        top10Overall.push({ ...item, rank: currentRank });
        if (athlete) {
          athlete.eliteBadges.push({
            grade,
            category: "overall",
            categoryLabel: "Overall Top 10",
            rank: currentRank,
            valueDisplay: `${item.compositeScore.toFixed(1)} / 100`,
          });
        }
      }
    }

    // Identify multi-category standouts (Top 5 in 2 or more individual tests, or 2+ elite categories)
    const multiCategoryStandouts: { athleteId: string; categories: string[] }[] = [];
    for (const a of cohort) {
      const individualTop5 = a.eliteBadges.filter((b) => b.category !== "overall");
      if (individualTop5.length >= 2) {
        a.isMultiCategoryStandout = true;
        multiCategoryStandouts.push({
          athleteId: a.athleteId,
          categories: a.eliteBadges.map((b) => `${b.categoryLabel} (#${b.rank})`),
        });
      }
    }
    multiCategoryStandouts.sort((a, b) => {
      if (b.categories.length !== a.categories.length) return b.categories.length - a.categories.length;
      return (nameById.get(a.athleteId) ?? "").localeCompare(nameById.get(b.athleteId) ?? "");
    });

    eliteByGrade.push({
      grade,
      gradeLabel: gradeLabel(grade),
      athleteCount: cohort.length,
      completeFourTestCount: completeAthletes.length,
      top5FortyYard,
      top5Shuttle,
      top5Vertical,
      top5Broad,
      top10Overall,
      multiCategoryStandouts,
    });
  }

  // Step 3: Assign multi-label Priority Categories (P1-P6) and human-readable Selection Reasons
  const allAthletes = [...auditedMap.values()];
  for (const a of allAthletes) {
    const priorities: PriorityCode[] = [];
    const reasons: string[] = [];

    const hasAward = a.awards.length > 0;
    const isElite = a.eliteBadges.length > 0;
    const hasRanking = a.existingRankings.length > 0;
    const needsVerification = a.verificationFlags.length > 0;
    const completelyMissing = a.recordedCombineTestCount === 0;
    const partiallyMissing = a.recordedCombineTestCount > 0 && a.recordedCombineTestCount < CORE_TEST_SLUGS.length;

    if (hasAward) {
      priorities.push("P1");
      reasons.push(`Award Winner: ${a.awards.map((aw) => `${aw.label} (${aw.categoryLabel})`).join("; ")}`);
    }

    if (isElite) {
      priorities.push("P2");
      const badgeSummary = a.eliteBadges.map((b) => `${gradeLabel(b.grade)} ${b.categoryLabel} #${b.rank}`).join("; ");
      reasons.push(
        a.isMultiCategoryStandout
          ? `Multi-Category Elite Standout: ${badgeSummary}`
          : `Elite Combine Performer: ${badgeSummary}`,
      );
    }

    if (hasAward || isElite || hasRanking) {
      priorities.push("P3");
      if (hasRanking) {
        reasons.push(`Existing Ranking: ${a.existingRankings.map((r) => `${r.title} (#${r.rank})`).join("; ")}`);
      } else if (!hasAward && !isElite) {
        reasons.push("Football Ranking Candidate");
      } else {
        reasons.push("Football Ranking Candidate (award / elite combine evaluation)");
      }
    }

    if (needsVerification) {
      priorities.push("P4");
      reasons.push(`Verification Required: ${a.verificationFlags.map((f) => f.reason).join(" | ")}`);
    }

    if (completelyMissing) {
      priorities.push("P5");
      reasons.push("Completely Missing Combine Data (0 of 4 core tests recorded)");
    } else if (partiallyMissing) {
      priorities.push("P6");
      reasons.push(
        `Partially Missing Combine Data (${a.recordedCombineTestCount}/4 tests recorded; missing ${a.missingCombineTests.map((s) => CORE_TEST_META[s].name).join(", ")})`,
      );
    }

    if (a.hasMissingGrade) reasons.push("Missing grade info");
    if (a.hasMissingPosition) reasons.push("Missing position info");
    if (a.hasInvalidOrIncompleteMeasurements) {
      const measIssues = a.missingDataIssues.filter((i) => /height|weight|invalid or rejected/i.test(i));
      if (measIssues.length) reasons.push(`Incomplete/invalid measurements: ${measIssues.join(", ")}`);
    }

    a.priorities = PRIORITY_ORDER.filter((p) => priorities.includes(p));
    a.highestPriority = a.priorities[0] ?? null;
    a.selectionReasons = dedupeStrings(reasons);
  }

  // Sort complete database cleanly by grade, then name
  allAthletes.sort((a, b) => {
    const ga = a.grade ?? 99;
    const gb = b.grade ?? 99;
    if (ga !== gb) return ga - gb;
    return a.fullName.localeCompare(b.fullName);
  });

  const mvpsAndAwardWinners = allAthletes
    .filter((a) => a.priorities.includes("P1"))
    .sort((a, b) => (a.grade ?? 99) - (b.grade ?? 99) || a.fullName.localeCompare(b.fullName));

  const rankingCandidates = allAthletes
    .filter((a) => a.priorities.includes("P3"))
    .sort((a, b) => {
      const pa = priorityRank(a.highestPriority);
      const pb = priorityRank(b.highestPriority);
      if (pa !== pb) return pa - pb;
      if ((b.overallGradeRelativeScore ?? -1) !== (a.overallGradeRelativeScore ?? -1)) {
        return (b.overallGradeRelativeScore ?? -1) - (a.overallGradeRelativeScore ?? -1);
      }
      return a.fullName.localeCompare(b.fullName);
    });

  const verificationCandidates = allAthletes
    .filter((a) => a.priorities.includes("P4"))
    .sort((a, b) => b.verificationFlags.length - a.verificationFlags.length || a.fullName.localeCompare(b.fullName));

  const completelyMissingResults = allAthletes.filter((a) => a.priorities.includes("P5"));
  const partiallyMissingResults = allAthletes.filter((a) => a.priorities.includes("P6"));

  // Master priority invitation list: every athlete with >= 1 priority (deduplicated by athleteId),
  // sorted by highest priority (P1..P6), then schedule division, then grade-relative score, then name.
  const masterPriorityList = allAthletes
    .filter((a) => a.priorities.length > 0)
    .sort((a, b) => {
      const pa = priorityRank(a.highestPriority);
      const pb = priorityRank(b.highestPriority);
      if (pa !== pb) return pa - pb;
      if (b.priorities.length !== a.priorities.length) return b.priorities.length - a.priorities.length;
      const da = SCHEDULE_DIVISIONS[a.scheduleDivision].sortOrder;
      const db = SCHEDULE_DIVISIONS[b.scheduleDivision].sortOrder;
      if (da !== db) return da - db;
      return a.fullName.localeCompare(b.fullName);
    });

  // Step 4: Build Section 9 Summary statistics
  const gradeBuckets: { key: string; label: string; filter: (a: AuditedAthlete) => boolean }[] = [
    ...AUDIT_GRADES.map((g) => ({ key: String(g), label: gradeLabel(g), filter: (a: AuditedAthlete) => a.grade === g })),
    {
      key: "other_or_missing",
      label: "Missing / Other Grade",
      filter: (a: AuditedAthlete) => !isAuditGrade(a.grade),
    },
  ];

  const byGrade = gradeBuckets.map((b) => {
    const group = allAthletes.filter(b.filter);
    return {
      gradeKey: b.key,
      gradeLabel: b.label,
      total: group.length,
      complete4Tests: group.filter((a) => a.recordedCombineTestCount === 4).length,
      partiallyMissing: group.filter((a) => a.priorities.includes("P6")).length,
      completelyMissing: group.filter((a) => a.priorities.includes("P5")).length,
      eliteCount: group.filter((a) => a.priorities.includes("P2")).length,
      mvpCount: group.filter((a) => a.priorities.includes("P1")).length,
      verificationCount: group.filter((a) => a.priorities.includes("P4")).length,
    };
  });

  const byDivision = SCHEDULE_DIVISION_ORDER.map((divKey) => {
    const meta = SCHEDULE_DIVISIONS[divKey];
    const group = allAthletes.filter((a) => a.scheduleDivision === divKey);
    const invited = group.filter((a) => a.priorities.length > 0);
    return {
      division: divKey,
      label: meta.label,
      timeBlock: meta.timeBlock,
      totalAthletes: group.length,
      selectedForInvite: invited.length,
      availabilityConfirmed: invited.filter((a) => ["dec_30", "dec_31", "either"].includes(a.availabilityStatus)).length,
      dateAssigned: invited.filter((a) => a.assignedDate !== null).length,
      unconfirmedDate: invited.filter((a) => a.assignedDate === null).length,
    };
  });

  const byPriority = PRIORITY_ORDER.map((code) => ({
    code,
    label: PRIORITY_DEFINITIONS[code].label,
    count: allAthletes.filter((a) => a.priorities.includes(code)).length,
  }));

  const awardCounts = new Map<AwardCategory, number>();
  for (const a of allAthletes) {
    const cats = new Set(a.awards.map((aw) => aw.category));
    for (const c of cats) awardCounts.set(c, (awardCounts.get(c) ?? 0) + 1);
  }
  const byAwardCategory = AWARD_CATEGORIES.map((c) => ({
    category: c.value,
    label: c.label,
    count: awardCounts.get(c.value) ?? 0,
  }));

  const flagCounts = new Map<VerificationFlagCode, number>();
  for (const a of allAthletes) {
    const codes = new Set(a.verificationFlags.map((f) => f.code));
    for (const code of codes) flagCounts.set(code, (flagCounts.get(code) ?? 0) + 1);
  }
  const byVerificationFlag = (Object.keys(VERIFICATION_FLAG_LABELS) as VerificationFlagCode[]).map((code) => ({
    code,
    label: VERIFICATION_FLAG_LABELS[code],
    count: flagCounts.get(code) ?? 0,
  }));

  const summary: AuditSummary = {
    generatedAt,
    referenceDate,
    totalAthletes: allAthletes.length,
    masterInvitationCount: masterPriorityList.length,
    completeFourTestAthletes: allAthletes.filter((a) => a.recordedCombineTestCount === 4).length,
    partiallyMissingAthletes: partiallyMissingResults.length,
    completelyMissingAthletes: completelyMissingResults.length,
    missingGradeCount: allAthletes.filter((a) => a.hasMissingGrade).length,
    missingPositionCount: allAthletes.filter((a) => a.hasMissingPosition).length,
    invalidOrIncompleteMeasurementCount: allAthletes.filter((a) => a.hasInvalidOrIncompleteMeasurements).length,
    mvpAndAwardWinnerCount: mvpsAndAwardWinners.length,
    elitePerformerCount: allAthletes.filter((a) => a.priorities.includes("P2")).length,
    multiCategoryStandoutCount: allAthletes.filter((a) => a.isMultiCategoryStandout).length,
    rankingCandidateCount: rankingCandidates.length,
    verificationFlaggedCount: verificationCandidates.length,
    byGrade,
    byDivision,
    byPriority,
    byAwardCategory,
    byVerificationFlag,
  };

  const athletesById: Record<string, AuditedAthlete> = Object.fromEntries(allAthletes.map((a) => [a.athleteId, a]));

  return {
    generatedAt,
    referenceDate,
    scoringMethodology: SCORING_METHODOLOGY,
    athletes: allAthletes,
    athletesById,
    eliteByGrade,
    mvpsAndAwardWinners,
    rankingCandidates,
    verificationCandidates,
    completelyMissingResults,
    partiallyMissingResults,
    masterPriorityList,
    summary,
  };
}
