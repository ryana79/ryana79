import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { runCombineAudit } from "@/lib/audit/engine";
import { AUDIT_SHEET_NAMES, buildAuditCsv, buildAuditWorkbook, REQUIRED_ATHLETE_COLUMNS } from "@/lib/audit/export";
import { classifyAwardText, divisionForGrade, WINTER_COMBINE_DRAFT_EVENT } from "@/lib/audit/constants";
import { fetchAllPaginated } from "@/lib/audit/load";
import type { AuditAthleteInput, AuditAwardInput, AuditCombineResultInput, AuditExportSection } from "@/lib/audit/types";

function makeAthlete(overrides: Partial<AuditAthleteInput> & { id: string; first_name: string; last_name: string }): AuditAthleteInput {
  return {
    slug: `${overrides.first_name}-${overrides.last_name}`.toLowerCase(),
    display_name: null,
    combine_number: null,
    graduation_year: 2031,
    current_grade: 8,
    primary_position: "WR",
    secondary_position: null,
    team: "Eagles",
    town: "Old Bridge",
    state: "NJ",
    height_in: 66,
    weight_lb: 130,
    awards: [],
    profile_status: "draft",
    public_visibility: false,
    birth_date: "2012-06-01",
    reported_age: null,
    ...overrides,
  };
}

function makeResult(
  athlete_id: string,
  test_slug: "forty_yard_dash" | "shuttle_5_10_5" | "vertical_jump" | "broad_jump",
  value: number,
  extra: Partial<AuditCombineResultInput> = {},
): AuditCombineResultInput {
  const meta = {
    forty_yard_dash: { name: "40-Yard Dash", unit: "s" },
    shuttle_5_10_5: { name: "5-10-5 Shuttle", unit: "s" },
    vertical_jump: { name: "Vertical Jump", unit: "in" },
    broad_jump: { name: "Broad Jump", unit: "in" },
  }[test_slug];
  return {
    id: `${athlete_id}-${test_slug}-${extra.attempt_number ?? 1}`,
    athlete_id,
    event_id: "ev-tb",
    event_title: "2026 Turkey Bowl",
    event_slug: "turkey-bowl",
    test_slug,
    test_name: meta.name,
    value,
    unit: meta.unit,
    expected_unit: meta.unit,
    attempt_number: 1,
    protocol: "laser",
    tested_on: "2026-11-28",
    verification_status: "unverified",
    raw_input: null,
    notes: null,
    ...extra,
  };
}

describe("audit constants & helpers", () => {
  it("maps grades 2-9 into exact Winter Combine divisions and unassigned otherwise", () => {
    expect(divisionForGrade(2)).toBe("2nd-3rd");
    expect(divisionForGrade(3)).toBe("2nd-3rd");
    expect(divisionForGrade(4)).toBe("4th-5th");
    expect(divisionForGrade(5)).toBe("4th-5th");
    expect(divisionForGrade(6)).toBe("6th-7th");
    expect(divisionForGrade(7)).toBe("6th-7th");
    expect(divisionForGrade(8)).toBe("8th-9th");
    expect(divisionForGrade(9)).toBe("8th-9th");
    expect(divisionForGrade(null)).toBe("unassigned");
    expect(divisionForGrade(10)).toBe("unassigned");
  });

  it("classifies MVP, All-Star, and Coach-nominated standout award text accurately", () => {
    expect(classifyAwardText("Turkey Bowl Overall MVP")).toBe("overall_mvp");
    expect(classifyAwardText("Offensive MVP Belt")).toBe("offensive_mvp");
    expect(classifyAwardText("Defensive MVP")).toBe("defensive_mvp");
    expect(classifyAwardText("Youth Division MVP")).toBe("youth_division_mvp");
    expect(classifyAwardText("Older Division MVP")).toBe("older_division_mvp");
    expect(classifyAwardText("7v7 All-Star Selection")).toBe("all_star");
    expect(classifyAwardText("Coach-Nominated Standout")).toBe("coach_standout");
    expect(classifyAwardText("Sportsmanship Award")).toBe("other");
  });

  it("defines the FREE Dec 30-31, 2026 Winter Combine draft event without inventing venue, address, or Jotform URL", () => {
    expect(WINTER_COMBINE_DRAFT_EVENT.status).toBe("draft");
    expect(WINTER_COMBINE_DRAFT_EVENT.price_cents).toBe(0);
    expect(WINTER_COMBINE_DRAFT_EVENT.price_note).toBe("FREE");
    expect(WINTER_COMBINE_DRAFT_EVENT.event_date).toBe("2026-12-30");
    expect(WINTER_COMBINE_DRAFT_EVENT.eligible_grades).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(WINTER_COMBINE_DRAFT_EVENT.itinerary).toHaveLength(4);
    expect(WINTER_COMBINE_DRAFT_EVENT.venue_name).toBeNull();
    expect(WINTER_COMBINE_DRAFT_EVENT.address_line).toBeNull();
    expect(WINTER_COMBINE_DRAFT_EVENT.city).toBeNull();
    expect(WINTER_COMBINE_DRAFT_EVENT.state).toBeNull();
    expect(WINTER_COMBINE_DRAFT_EVENT.postal_code).toBeNull();
    expect(WINTER_COMBINE_DRAFT_EVENT.jotform_form_id).toBeNull();
    expect(WINTER_COMBINE_DRAFT_EVENT.jotform_url).toBeNull();
  });
});

describe("full-database pagination loader", () => {
  it("fetches every page beyond page 1 until exhausted", async () => {
    const all = Array.from({ length: 2350 }, (_, i) => ({ id: i + 1 }));
    let calls = 0;
    const fetched = await fetchAllPaginated(async (from, to) => {
      calls += 1;
      return { data: all.slice(from, to + 1), error: null };
    }, 1000);
    expect(calls).toBe(3);
    expect(fetched).toHaveLength(2350);
    expect(fetched[2349]).toEqual({ id: 2350 });
  });
});

describe("Combine Audit & Evaluation Engine", () => {
  it("computes Top 5 per test, Top 10 overall grade-relative composite, and multi-category standouts per grade", () => {
    // 12 athletes in 8th grade with all 4 tests + 1 athlete with only 3 tests
    const athletes: AuditAthleteInput[] = [];
    const results: AuditCombineResultInput[] = [];

    for (let i = 1; i <= 12; i++) {
      const id = `ath-g8-${i}`;
      athletes.push(
        makeAthlete({
          id,
          first_name: `Player${String(i).padStart(2, "0")}`,
          last_name: "Eighth",
          combine_number: String(100 + i),
          current_grade: 8,
          profile_status: i === 1 ? "approved" : "draft",
          public_visibility: i === 1,
        }),
      );
      // Player01 is fastest & highest across all 4 tests
      results.push(
        makeResult(id, "forty_yard_dash", 4.8 + i * 0.08),
        makeResult(id, "shuttle_5_10_5", 4.45 + i * 0.07),
        makeResult(id, "vertical_jump", 30 - i * 0.8),
        makeResult(id, "broad_jump", 108 - i * 2),
      );
    }

    // Athlete with 3 tests (missing broad jump) -> must NOT appear in Top 10 Overall
    athletes.push(makeAthlete({ id: "ath-partial", first_name: "Partial", last_name: "Eighth", current_grade: 8 }));
    results.push(
      makeResult("ath-partial", "forty_yard_dash", 4.81),
      makeResult("ath-partial", "shuttle_5_10_5", 4.46),
      makeResult("ath-partial", "vertical_jump", 29.5),
    );

    const report = runCombineAudit({ athletes, results, awards: [], rankings: [], siteOrigin: "https://22nextgen.com" });
    const g8 = report.eliteByGrade.find((g) => g.grade === 8)!;

    expect(g8.athleteCount).toBe(13);
    expect(g8.completeFourTestCount).toBe(12);
    expect(g8.top5FortyYard).toHaveLength(5);
    expect(g8.top5Shuttle).toHaveLength(5);
    expect(g8.top5Vertical).toHaveLength(5);
    expect(g8.top5Broad).toHaveLength(5);
    expect(g8.top10Overall).toHaveLength(10);
    expect(g8.top5FortyYard[0].athleteId).toBe("ath-partial");
    expect(g8.top10Overall[0].athleteId).toBe("ath-g8-1");
    expect(g8.top10Overall[0].compositeScore).toBeCloseTo(93.8, 1);
    expect(g8.top10Overall.some((x) => x.athleteId === "ath-partial")).toBe(false);

    // Multi-category standout check
    const p1 = report.athletesById["ath-g8-1"];
    expect(p1.isMultiCategoryStandout).toBe(true);
    expect(p1.priorities).toContain("P2");
    expect(p1.priorities).toContain("P3");
    expect(p1.profileUrl).toBe("https://22nextgen.com/athletes/player01-eighth");

    // Partial athlete gets P2 (elite in 40/shuttle/vert), P3, AND P6 (partially missing), with no fabricated composite score
    const partial = report.athletesById["ath-partial"];
    expect(partial.overallGradeRelativeScore).toBeNull();
    expect(partial.priorities).toContain("P2");
    expect(partial.priorities).toContain("P6");
    expect(partial.priorities).not.toContain("P5");
    expect(partial.profileUrl).toBe("https://22nextgen.com/admin/athletes/ath-partial");
  });

  it("includes every MVP, All-Star, and Coach-nominated standout regardless of combine scores", () => {
    const athletes = [
      makeAthlete({ id: "mvp-no-scores", first_name: "Zero", last_name: "Scores", current_grade: 5 }),
      makeAthlete({ id: "legacy-allstar", first_name: "Legacy", last_name: "Star", current_grade: 6, awards: ["7v7 All-Star Selection"] }),
    ];
    const awards: AuditAwardInput[] = [
      {
        id: "aw-1",
        athlete_id: "mvp-no-scores",
        event_id: "ev-tb",
        event_title: "2026 Turkey Bowl",
        award_category: "youth_division_mvp",
        award_label: "Turkey Bowl Youth Division MVP",
        division: "Youth Division",
        awarded_on: "2026-11-28",
        notes: null,
      },
    ];
    const report = runCombineAudit({ athletes, results: [], awards, rankings: [] });
    expect(report.mvpsAndAwardWinners.map((a) => a.athleteId)).toEqual(["mvp-no-scores", "legacy-allstar"]);

    const mvp = report.athletesById["mvp-no-scores"];
    expect(mvp.priorities).toEqual(["P1", "P3", "P5"]);
    expect(mvp.scheduleDivision).toBe("4th-5th");
    expect(mvp.sessionTimeBlock).toBe("11:00 AM–12:20 PM");
  });

  it("flags exceptional grade-aware results, unit mismatches, data-entry errors, attempt discrepancies, and cross-test inconsistency without mutating stored data", () => {
    const athletes = [
      // 3rd grader with 4.9s 40-yard dash (exceptionally fast for 3rd grade < 5.80s) + inconsistent unit on vertical
      makeAthlete({ id: "flag-fast", first_name: "Speedy", last_name: "Third", current_grade: 3 }),
      // 7th grader with broad jump < 40" (feet entered instead of inches?) and huge attempt discrepancy
      makeAthlete({ id: "flag-err", first_name: "Entry", last_name: "Error", current_grade: 7 }),
      // 8th grader cohort for cross-test percentile inconsistency
      makeAthlete({ id: "g8-inconsistent", first_name: "Split", last_name: "Perf", current_grade: 8 }),
      makeAthlete({ id: "g8-norm-1", first_name: "Norm", last_name: "One", current_grade: 8 }),
      makeAthlete({ id: "g8-norm-2", first_name: "Norm", last_name: "Two", current_grade: 8 }),
      makeAthlete({ id: "g8-norm-3", first_name: "Norm", last_name: "Three", current_grade: 8 }),
    ];

    const results: AuditCombineResultInput[] = [
      makeResult("flag-fast", "forty_yard_dash", 4.9),
      makeResult("flag-fast", "vertical_jump", 25, { unit: "cm", expected_unit: "in", raw_input: "63 cm" }),

      makeResult("flag-err", "broad_jump", 36, { raw_input: "7.5 ft" }),
      makeResult("flag-err", "forty_yard_dash", 5.2, { attempt_number: 1 }),
      makeResult("flag-err", "forty_yard_dash", 6.1, { attempt_number: 2 }),

      // g8-inconsistent is #1 in 40-yard dash (100th pct) and last in broad jump (0th pct) -> 100pt spread!
      makeResult("g8-inconsistent", "forty_yard_dash", 4.85),
      makeResult("g8-inconsistent", "broad_jump", 65),
      makeResult("g8-norm-1", "forty_yard_dash", 5.1),
      makeResult("g8-norm-1", "broad_jump", 95),
      makeResult("g8-norm-2", "forty_yard_dash", 5.3),
      makeResult("g8-norm-2", "broad_jump", 90),
      makeResult("g8-norm-3", "forty_yard_dash", 5.5),
      makeResult("g8-norm-3", "broad_jump", 85),
    ];

    const snapshot = JSON.stringify(results);
    const report = runCombineAudit({ athletes, results, awards: [], rankings: [] });
    // Guarantee non-mutation
    expect(JSON.stringify(results)).toBe(snapshot);

    const fast = report.athletesById["flag-fast"];
    expect(fast.priorities).toContain("P4");
    expect(fast.verificationFlags.some((f) => f.code === "exceptionally_fast_40")).toBe(true);
    expect(fast.verificationFlags.some((f) => f.code === "unusually_high_vertical")).toBe(true);
    expect(fast.verificationFlags.some((f) => f.code === "inconsistent_units")).toBe(true);
    expect(fast.testsRequiringReevaluation).toContain("40-Yard Dash");
    expect(fast.testsRequiringReevaluation).toContain("Vertical Jump");

    const err = report.athletesById["flag-err"];
    expect(err.verificationFlags.some((f) => f.code === "potential_data_entry_error")).toBe(true);
    expect(err.verificationFlags.some((f) => f.code === "attempt_discrepancy")).toBe(true);
    expect(err.verificationFlags.some((f) => f.code === "inconsistent_units")).toBe(true);

    const inc = report.athletesById["g8-inconsistent"];
    expect(inc.verificationFlags.some((f) => f.code === "inconsistent_cross_test")).toBe(true);
  });

  it("separates completely missing (P5) from partially missing (P6), flags missing grade/position/measurements, and never auto-assigns Dec 30 vs Dec 31", () => {
    const athletes = [
      makeAthlete({
        id: "missing-all",
        first_name: "Missing",
        last_name: "All",
        current_grade: null,
        primary_position: null,
        height_in: null,
        weight_lb: null,
        birth_date: null,
        reported_age: null,
      }),
      makeAthlete({ id: "missing-partial", first_name: "Missing", last_name: "Partial", current_grade: 4, birth_date: null, reported_age: 10 }),
    ];
    const results = [makeResult("missing-partial", "forty_yard_dash", 6.1)];

    const report = runCombineAudit({
      athletes,
      results,
      awards: [],
      rankings: [],
      invitations: [
        // Attempt to pass an assigned_date while availability is still unconfirmed -> engine must keep assignedDate null!
        { athlete_id: "missing-partial", invitation_status: "invited", availability_status: "unconfirmed", assigned_date: "2026-12-30", notes: null },
      ],
    });

    expect(report.completelyMissingResults.map((a) => a.athleteId)).toEqual(["missing-all"]);
    expect(report.partiallyMissingResults.map((a) => a.athleteId)).toEqual(["missing-partial"]);

    const all = report.athletesById["missing-all"];
    expect(all.hasMissingGrade).toBe(true);
    expect(all.hasMissingPosition).toBe(true);
    expect(all.hasInvalidOrIncompleteMeasurements).toBe(true);
    expect(all.age).toBeNull();
    expect(all.scheduleDivision).toBe("unassigned");
    expect(all.assignedDate).toBeNull();

    const partial = report.athletesById["missing-partial"];
    expect(partial.age).toBe(10);
    expect(partial.assignedDate).toBeNull();
    expect(partial.missingCombineTests).toEqual(["shuttle_5_10_5", "vertical_jump", "broad_jump"]);
  });

  it("builds a 9-sheet Excel workbook and CSVs with all 20 required columns, zero duplicates on Master List, and OWASP formula protection", async () => {
    const athletes = [
      makeAthlete({ id: "a1", first_name: "=CMD()", last_name: "Athlete", combine_number: "TB-01", current_grade: 6 }),
      makeAthlete({ id: "a2", first_name: "Jordan", last_name: "Two", combine_number: null, current_grade: 9, town: null, birth_date: null }),
    ];
    const results = [
      makeResult("a1", "forty_yard_dash", 5.4),
      makeResult("a1", "shuttle_5_10_5", 4.9),
      makeResult("a1", "vertical_jump", 22),
      makeResult("a1", "broad_jump", 84),
    ];
    const awards: AuditAwardInput[] = [
      { id: "aw1", athlete_id: "a1", event_id: "ev-tb", event_title: "2026 Turkey Bowl", award_category: "overall_mvp", award_label: "Turkey Bowl Overall MVP", division: "Youth", awarded_on: "2026-11-28", notes: null },
    ];
    const rankings = [{ athlete_id: "a1", ranking_id: "rk-1", ranking_title: "NJ 6th Grade Top 25", rank: 2, status: "published" }];

    const report = runCombineAudit({ athletes, results, awards, rankings });

    // Master list must contain each athlete at most once even though a1 has P1 + P2 + P3
    const masterIds = report.masterPriorityList.map((a) => a.athleteId);
    expect(new Set(masterIds).size).toBe(masterIds.length);
    expect(report.athletesById["a1"].priorities).toEqual(["P1", "P2", "P3"]);

    // Excel workbook verification
    const bytes = await buildAuditWorkbook(report);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(bytes) as unknown as ExcelJS.Buffer);

    expect(wb.worksheets.map((w) => w.name)).toEqual(Object.values(AUDIT_SHEET_NAMES));

    const completeSheet = wb.getWorksheet(AUDIT_SHEET_NAMES.complete)!;
    const headerValues = (completeSheet.getRow(1).values as unknown[]).slice(1).map(String);
    for (const col of REQUIRED_ATHLETE_COLUMNS) {
      expect(headerValues).toContain(col);
    }

    // Check OWASP formula sanitization on sheet 1
    const firstRowName = String(completeSheet.getRow(2).getCell(1).value);
    expect(firstRowName.startsWith("'=")).toBe(true);

    // Check missing values explicitly marked "Missing" for a2
    const row3Values = (completeSheet.getRow(3).values as unknown[]).slice(1).map(String);
    expect(row3Values).toContain("Missing");

    // Check Summary sheet includes totals & division headers
    const summarySheet = wb.getWorksheet(AUDIT_SHEET_NAMES.summary)!;
    const summaryText = Array.from({ length: summarySheet.rowCount }, (_, i) =>
      ((summarySheet.getRow(i + 1).values as unknown[]) ?? []).join(" "),
    ).join("\n");
    expect(summaryText).toContain("Total Athletes Analyzed");
    expect(summaryText).toContain("2nd–3rd Grade");
    expect(summaryText).toContain("P1 — MVP / Award Winner");

    // CSV exports for all 9 sections
    const sections: AuditExportSection[] = [
      "complete",
      "elite",
      "mvps",
      "ranking",
      "verification",
      "missing_complete",
      "missing_partial",
      "master",
      "summary",
    ];
    for (const sec of sections) {
      const csv = buildAuditCsv(report, sec);
      expect(csv.startsWith("\uFEFF")).toBe(true);
      expect(csv.split("\r\n").length).toBeGreaterThanOrEqual(2);
    }
    const masterCsv = buildAuditCsv(report, "master");
    expect(masterCsv).toContain("'=CMD() Athlete");
  });
});
