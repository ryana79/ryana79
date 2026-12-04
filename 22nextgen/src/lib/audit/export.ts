import ExcelJS from "exceljs";
import { toCsv } from "@/lib/csv";
import { formatHeight, formatWeight } from "@/lib/format";
import { CORE_TEST_META, gradeLabel, PRIORITY_DEFINITIONS } from "./constants";
import { formatCoreTestValue } from "./engine";
import type { AuditedAthlete, AuditExportSection, AuditReport } from "./types";

export const AUDIT_SHEET_NAMES = {
  complete: "1. Complete Athlete Database",
  elite: "2. Elite Performers by Grade",
  mvps: "3. MVPs and Award Winners",
  ranking: "4. Ranking Candidates",
  verification: "5. Verification Candidates",
  missing_complete: "6. Completely Missing Results",
  missing_partial: "7. Partially Missing Results",
  master: "8. Master Priority Invite List",
  summary: "9. Summary of Athletes",
} as const satisfies Record<AuditExportSection, string>;

export const REQUIRED_ATHLETE_COLUMNS = [
  "Full Name",
  "Athlete ID",
  "Combine Number",
  "Age",
  "Grade",
  "Graduation Class",
  "Position(s)",
  "Town",
  "Football Team",
  "Height",
  "Weight",
  "40-Yard Dash",
  "5-10-5 Shuttle",
  "Vertical Jump",
  "Broad Jump",
  "Awards Received",
  "Existing Ranking",
  "Reason for Selection",
  "Tests Requiring Reevaluation",
  "Athlete Profile URL",
] as const;

const MISSING = "Missing";

function sanitizeExcelText(value: unknown): string | number {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "number") return Number.isFinite(value) ? value : "";
  const s = String(value);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

function availabilityLabel(status: AuditedAthlete["availabilityStatus"]): string {
  switch (status) {
    case "dec_30":
      return "Confirmed: Dec 30";
    case "dec_31":
      return "Confirmed: Dec 31";
    case "either":
      return "Confirmed: Either Day";
    case "unavailable":
      return "Unavailable";
    default:
      return "Unconfirmed";
  }
}

export function requiredAthleteRow(a: AuditedAthlete): Record<string, string | number> {
  return {
    "Full Name": a.fullName,
    "Athlete ID": a.athleteId,
    "Combine Number": a.combineNumber ?? MISSING,
    Age: a.age !== null ? a.age : MISSING,
    Grade: a.grade !== null ? gradeLabel(a.grade) : MISSING,
    "Graduation Class": a.graduationClass !== null ? a.graduationClass : MISSING,
    "Position(s)": a.positions.length ? a.positions.join(" / ") : MISSING,
    Town: a.town ?? MISSING,
    "Football Team": a.footballTeam ?? MISSING,
    Height: formatHeight(a.heightIn) ?? MISSING,
    Weight: formatWeight(a.weightLb) ?? MISSING,
    "40-Yard Dash": formatCoreTestValue("forty_yard_dash", a.fortyYardDash),
    "5-10-5 Shuttle": formatCoreTestValue("shuttle_5_10_5", a.shuttle5105),
    "Vertical Jump": formatCoreTestValue("vertical_jump", a.verticalJump),
    "Broad Jump": formatCoreTestValue("broad_jump", a.broadJump),
    "Awards Received": a.awards.length ? a.awards.map((aw) => `${aw.label} (${aw.categoryLabel})`).join("; ") : "None",
    "Existing Ranking": a.existingRankings.length
      ? a.existingRankings.map((r) => `${r.title}: #${r.rank}`).join("; ")
      : "None",
    "Reason for Selection": a.selectionReasons.length ? a.selectionReasons.join("; ") : "Not selected (complete profile, no flags)",
    "Tests Requiring Reevaluation": a.testsRequiringReevaluation.length ? a.testsRequiringReevaluation.join("; ") : "None",
    "Athlete Profile URL": a.profileUrl,
  };
}

function scheduleColumns(a: AuditedAthlete): Record<string, string> {
  return {
    "Priority Categories": a.priorities.length ? a.priorities.map((p) => PRIORITY_DEFINITIONS[p].label).join("; ") : "None",
    "Winter Combine Division": a.scheduleDivisionLabel,
    "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
    "Availability Status": availabilityLabel(a.availabilityStatus),
    "Assigned Date": a.assignedDate ?? "TBD — Confirm Availability First",
  };
}

export function buildSectionTable(
  report: AuditReport,
  section: AuditExportSection,
): { headers: string[]; rows: Record<string, string | number>[] } {
  switch (section) {
    case "complete": {
      const headers = [
        ...REQUIRED_ATHLETE_COLUMNS,
        "Priority Categories",
        "Grade-Relative Score",
        "Multi-Category Standout",
        "Missing Data Issues",
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
        "Availability Status",
        "Assigned Date",
      ];
      const rows = report.athletes.map((a) => ({
        ...requiredAthleteRow(a),
        ...scheduleColumns(a),
        "Grade-Relative Score": a.overallGradeRelativeScore !== null ? a.overallGradeRelativeScore : MISSING,
        "Multi-Category Standout": a.isMultiCategoryStandout ? "Yes" : "No",
        "Missing Data Issues": a.missingDataIssues.length ? a.missingDataIssues.join("; ") : "None",
      }));
      return { headers, rows };
    }

    case "elite": {
      const headers = [
        "Grade Group",
        "Elite Category",
        "Category Rank",
        "Category Value / Score",
        "Multi-Category Standout",
        "All Elite Categories",
        ...REQUIRED_ATHLETE_COLUMNS,
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
      ];
      const rows: Record<string, string | number>[] = [];
      for (const g of report.eliteByGrade) {
        const pushEntries = (
          categoryLabel: string,
          entries: { athleteId: string; rank: number; display: string }[],
        ) => {
          for (const e of entries) {
            const a = report.athletesById[e.athleteId];
            if (!a) continue;
            rows.push({
              "Grade Group": g.gradeLabel,
              "Elite Category": categoryLabel,
              "Category Rank": e.rank,
              "Category Value / Score": e.display,
              "Multi-Category Standout": a.isMultiCategoryStandout ? "Yes" : "No",
              "All Elite Categories": a.eliteBadges.map((b) => `${b.categoryLabel} (#${b.rank})`).join("; "),
              ...requiredAthleteRow(a),
              "Winter Combine Division": a.scheduleDivisionLabel,
              "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
            });
          }
        };
        pushEntries(
          "Top 5 — 40-Yard Dash",
          g.top5FortyYard.map((x) => ({ ...x, display: formatCoreTestValue("forty_yard_dash", x.value) })),
        );
        pushEntries(
          "Top 5 — 5-10-5 Shuttle",
          g.top5Shuttle.map((x) => ({ ...x, display: formatCoreTestValue("shuttle_5_10_5", x.value) })),
        );
        pushEntries(
          "Top 5 — Vertical Jump",
          g.top5Vertical.map((x) => ({ ...x, display: formatCoreTestValue("vertical_jump", x.value) })),
        );
        pushEntries(
          "Top 5 — Broad Jump",
          g.top5Broad.map((x) => ({ ...x, display: formatCoreTestValue("broad_jump", x.value) })),
        );
        pushEntries(
          "Top 10 — Overall (Grade-Relative 4-Test Composite)",
          g.top10Overall.map((x) => ({ ...x, display: `${x.compositeScore.toFixed(1)} / 100 (z: ${x.zScoreAvg >= 0 ? "+" : ""}${x.zScoreAvg.toFixed(2)})` })),
        );
      }
      return { headers, rows };
    }

    case "mvps": {
      const headers = [
        "Award Categories",
        "Award Division(s)",
        "Combine Tests Recorded",
        ...REQUIRED_ATHLETE_COLUMNS,
        "Priority Categories",
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
      ];
      const rows = report.mvpsAndAwardWinners.map((a) => ({
        "Award Categories": [...new Set(a.awards.map((aw) => aw.categoryLabel))].join("; "),
        "Award Division(s)": [...new Set(a.awards.map((aw) => aw.division).filter(Boolean))].join("; ") || MISSING,
        "Combine Tests Recorded": `${a.recordedCombineTestCount} / 4`,
        ...requiredAthleteRow(a),
        "Priority Categories": a.priorities.map((p) => PRIORITY_DEFINITIONS[p].label).join("; "),
        "Winter Combine Division": a.scheduleDivisionLabel,
        "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
      }));
      return { headers, rows };
    }

    case "ranking": {
      const headers = [
        "Highest Priority",
        "Priority Categories",
        "Grade-Relative Score",
        "Grade Overall Rank",
        "Multi-Category Standout",
        ...REQUIRED_ATHLETE_COLUMNS,
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
      ];
      const rows = report.rankingCandidates.map((a) => ({
        "Highest Priority": a.highestPriority ? PRIORITY_DEFINITIONS[a.highestPriority].label : "None",
        "Priority Categories": a.priorities.map((p) => PRIORITY_DEFINITIONS[p].label).join("; "),
        "Grade-Relative Score": a.overallGradeRelativeScore !== null ? a.overallGradeRelativeScore : MISSING,
        "Grade Overall Rank": a.overallGradeRank !== null ? `#${a.overallGradeRank}` : MISSING,
        "Multi-Category Standout": a.isMultiCategoryStandout ? "Yes" : "No",
        ...requiredAthleteRow(a),
        "Winter Combine Division": a.scheduleDivisionLabel,
        "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
      }));
      return { headers, rows };
    }

    case "verification": {
      const headers = [
        "Flag Count",
        "Flag Categories",
        "Exact Verification Reasons",
        ...REQUIRED_ATHLETE_COLUMNS,
        "Priority Categories",
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
      ];
      const rows = report.verificationCandidates.map((a) => ({
        "Flag Count": a.verificationFlags.length,
        "Flag Categories": [...new Set(a.verificationFlags.map((f) => f.code))].join("; "),
        "Exact Verification Reasons": a.verificationFlags.map((f) => `[${f.test}] ${f.reason}`).join(" | "),
        ...requiredAthleteRow(a),
        "Priority Categories": a.priorities.map((p) => PRIORITY_DEFINITIONS[p].label).join("; "),
        "Winter Combine Division": a.scheduleDivisionLabel,
        "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
      }));
      return { headers, rows };
    }

    case "missing_complete": {
      const headers = [
        "Missing Data Issues",
        "Missing Grade",
        "Missing Position",
        "Incomplete/Invalid Measurements",
        ...REQUIRED_ATHLETE_COLUMNS,
        "Priority Categories",
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
      ];
      const rows = report.completelyMissingResults.map((a) => ({
        "Missing Data Issues": a.missingDataIssues.join("; "),
        "Missing Grade": a.hasMissingGrade ? "Yes" : "No",
        "Missing Position": a.hasMissingPosition ? "Yes" : "No",
        "Incomplete/Invalid Measurements": a.hasInvalidOrIncompleteMeasurements ? "Yes" : "No",
        ...requiredAthleteRow(a),
        "Priority Categories": a.priorities.map((p) => PRIORITY_DEFINITIONS[p].label).join("; "),
        "Winter Combine Division": a.scheduleDivisionLabel,
        "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
      }));
      return { headers, rows };
    }

    case "missing_partial": {
      const headers = [
        "Recorded Tests",
        "Missing Combine Tests",
        "Missing Data Issues",
        "Missing Grade",
        "Missing Position",
        "Incomplete/Invalid Measurements",
        ...REQUIRED_ATHLETE_COLUMNS,
        "Priority Categories",
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
      ];
      const rows = report.partiallyMissingResults.map((a) => ({
        "Recorded Tests": `${a.recordedCombineTestCount} / 4`,
        "Missing Combine Tests": a.missingCombineTests.map((s) => CORE_TEST_META[s].name).join("; "),
        "Missing Data Issues": a.missingDataIssues.join("; "),
        "Missing Grade": a.hasMissingGrade ? "Yes" : "No",
        "Missing Position": a.hasMissingPosition ? "Yes" : "No",
        "Incomplete/Invalid Measurements": a.hasInvalidOrIncompleteMeasurements ? "Yes" : "No",
        ...requiredAthleteRow(a),
        "Priority Categories": a.priorities.map((p) => PRIORITY_DEFINITIONS[p].label).join("; "),
        "Winter Combine Division": a.scheduleDivisionLabel,
        "Session Time Block (Dec 30 & 31)": a.sessionTimeBlock,
      }));
      return { headers, rows };
    }

    case "master": {
      const headers = [
        "Highest Priority",
        "Priority Categories",
        "Winter Combine Division",
        "Session Time Block (Dec 30 & 31)",
        "Availability Status",
        "Assigned Date",
        "Invitation Status",
        ...REQUIRED_ATHLETE_COLUMNS,
      ];
      const rows = report.masterPriorityList.map((a) => ({
        "Highest Priority": a.highestPriority ? PRIORITY_DEFINITIONS[a.highestPriority].label : "None",
        ...scheduleColumns(a),
        "Invitation Status": a.invitationStatus,
        ...requiredAthleteRow(a),
      }));
      return { headers, rows };
    }

    case "summary": {
      const s = report.summary;
      const headers = ["Section", "Metric", "Count / Value", "Details"];
      const rows: Record<string, string | number>[] = [
        { Section: "Overview", Metric: "Total Athletes Analyzed", "Count / Value": s.totalAthletes, Details: `Generated ${s.generatedAt}` },
        { Section: "Overview", Metric: "Master Priority Invitation List (Unique)", "Count / Value": s.masterInvitationCount, Details: "Deduplicated across P1–P6" },
        { Section: "Overview", Metric: "Complete 4-Test Combine Profiles", "Count / Value": s.completeFourTestAthletes, Details: "Have 40-yard, shuttle, vertical, and broad jump" },
        { Section: "Overview", Metric: "Partially Missing Combine Results (P6)", "Count / Value": s.partiallyMissingAthletes, Details: "1–3 core combine tests recorded" },
        { Section: "Overview", Metric: "Completely Missing Combine Results (P5)", "Count / Value": s.completelyMissingAthletes, Details: "0 core combine tests recorded" },
        { Section: "Overview", Metric: "MVPs & Award Winners (P1)", "Count / Value": s.mvpAndAwardWinnerCount, Details: "Included regardless of combine scores" },
        { Section: "Overview", Metric: "Elite Combine Performers (P2)", "Count / Value": s.elitePerformerCount, Details: "Top 5 per test or Top 10 overall (Grades 2–9)" },
        { Section: "Overview", Metric: "Multi-Category Elite Standouts", "Count / Value": s.multiCategoryStandoutCount, Details: "Top 5 in 2 or more combine tests within grade" },
        { Section: "Overview", Metric: "Football Ranking Candidates (P3)", "Count / Value": s.rankingCandidateCount, Details: "MVPs, Elite performers, and ranked athletes" },
        { Section: "Overview", Metric: "Performance Verification Required (P4)", "Count / Value": s.verificationFlaggedCount, Details: "Flagged for re-testing; no results altered" },
        { Section: "Missing Profile Info", Metric: "Missing Grade", "Count / Value": s.missingGradeCount, Details: "Needs grade confirmation for division assignment" },
        { Section: "Missing Profile Info", Metric: "Missing Position", "Count / Value": s.missingPositionCount, Details: "No primary or secondary position recorded" },
        { Section: "Missing Profile Info", Metric: "Incomplete / Invalid Measurements", "Count / Value": s.invalidOrIncompleteMeasurementCount, Details: "Missing/invalid height, weight, or rejected results" },
      ];
      for (const p of s.byPriority) {
        rows.push({ Section: "Priority Categories", Metric: p.label, "Count / Value": p.count, Details: "Multi-label count (athletes may appear in multiple priorities)" });
      }
      for (const d of s.byDivision) {
        rows.push({
          Section: "Winter Combine Divisions (FREE, Dec 30–31, 2026)",
          Metric: d.label,
          "Count / Value": d.selectedForInvite,
          Details: `${d.timeBlock} · Total in DB: ${d.totalAthletes} · Availability confirmed: ${d.availabilityConfirmed} · Date assigned: ${d.dateAssigned} · Unconfirmed: ${d.unconfirmedDate}`,
        });
      }
      for (const g of s.byGrade) {
        rows.push({
          Section: "By Grade",
          Metric: g.gradeLabel,
          "Count / Value": g.total,
          Details: `Complete 4 tests: ${g.complete4Tests} · Partial: ${g.partiallyMissing} · Missing all: ${g.completelyMissing} · Elite: ${g.eliteCount} · MVPs: ${g.mvpCount} · Verify: ${g.verificationCount}`,
        });
      }
      for (const aw of s.byAwardCategory) {
        rows.push({ Section: "Awards Breakdown", Metric: aw.label, "Count / Value": aw.count, Details: "Unique athletes with this award category" });
      }
      for (const vf of s.byVerificationFlag) {
        rows.push({ Section: "Verification Flags", Metric: vf.label, "Count / Value": vf.count, Details: "Unique athletes with this verification flag" });
      }
      rows.push({ Section: "Methodology", Metric: "Overall Combine Scoring", "Count / Value": "Grade-Relative 4-Test Composite", Details: report.scoringMethodology });
      rows.push({
        Section: "Scheduling Policy",
        Metric: "Dec 30 vs Dec 31 Assignment",
        "Count / Value": "Manual After Confirmation Only",
        Details: "All 4 grade-division blocks are available on both Dec 30 and Dec 31, 2026. Specific dates are never auto-assigned until availability is confirmed.",
      });
      return { headers, rows };
    }
  }
}

export function buildAuditCsv(report: AuditReport, section: AuditExportSection): string {
  const { headers, rows } = buildSectionTable(report, section);
  return toCsv(headers, rows);
}

function styleTableSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  headers: string[],
  rows: Record<string, string | number>[],
) {
  const ws = wb.addWorksheet(sheetName, { views: [{ state: "frozen", ySplit: 1 }] });
  const headerRow = ws.addRow(headers);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  headerRow.alignment = { vertical: "middle", wrapText: true };
  headerRow.height = 24;

  for (const r of rows) {
    ws.addRow(headers.map((h) => sanitizeExcelText(r[h])));
  }

  ws.columns.forEach((col, idx) => {
    const h = headers[idx] ?? "";
    const maxLen = Math.min(
      48,
      Math.max(
        h.length + 3,
        ...rows.slice(0, 200).map((r) => String(r[h] ?? "").length + 2),
      ),
    );
    col.width = Math.max(13, maxLen);
  });

  if (headers.length > 0) {
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, rows.length + 1), column: headers.length },
    };
  }
}

function buildSummarySheet(wb: ExcelJS.Workbook, report: AuditReport) {
  const ws = wb.addWorksheet(AUDIT_SHEET_NAMES.summary, { views: [{ state: "frozen", ySplit: 3 }] });
  const s = report.summary;

  const titleRow = ws.addRow(["22 NEXT GEN — Winter Combine Data Audit Summary (FREE, December 30–31, 2026)"]);
  titleRow.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
  titleRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF147DFF" } };
  titleRow.height = 28;
  ws.mergeCells("A1:H1");

  const metaRow = ws.addRow([
    `Generated: ${s.generatedAt} | Age Reference Date: ${s.referenceDate} | Dec 30 vs Dec 31 dates are NOT auto-assigned until availability is confirmed.`,
  ]);
  metaRow.font = { italic: true, size: 10, color: { argb: "FF475569" } };
  ws.mergeCells("A2:H2");
  ws.addRow([]);

  const addSectionHeader = (title: string, columns: string[]) => {
    const sec = ws.addRow([title]);
    sec.font = { bold: true, size: 12, color: { argb: "FF0F172A" } };
    const hdr = ws.addRow(columns);
    hdr.font = { bold: true, color: { argb: "FFFFFFFF" } };
    hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  };

  addSectionHeader("1. High-Level Totals", ["Metric", "Count", "Notes"]);
  const overviewRows: [string, number, string][] = [
    ["Total Athletes Analyzed (Full Database)", s.totalAthletes, "Paginated across all database rows"],
    ["Master Priority Invitation List (Unique Athletes)", s.masterInvitationCount, "Deduplicated across P1–P6"],
    ["Complete 4-Test Combine Profiles", s.completeFourTestAthletes, "40-yard, 5-10-5 shuttle, vertical jump, broad jump"],
    ["Partially Missing Combine Data (P6)", s.partiallyMissingAthletes, "1–3 core tests recorded"],
    ["Completely Missing Combine Data (P5)", s.completelyMissingAthletes, "0 core tests recorded"],
    ["MVPs & Award Winners (P1)", s.mvpAndAwardWinnerCount, "Included regardless of combine scores"],
    ["Elite Combine Performers (P2)", s.elitePerformerCount, "Top 5 per test or Top 10 overall (Grades 2nd–9th)"],
    ["Multi-Category Elite Standouts", s.multiCategoryStandoutCount, "Top 5 in 2+ individual combine tests within grade"],
    ["Football Ranking Candidates (P3)", s.rankingCandidateCount, "MVPs, Elite performers, and existing ranked athletes"],
    ["Performance Verification Required (P4)", s.verificationFlaggedCount, "Flagged for reevaluation; stored results untouched"],
    ["Missing Grade Information", s.missingGradeCount, "Grade required for Winter Combine division placement"],
    ["Missing Position Information", s.missingPositionCount, "No primary or secondary position recorded"],
    ["Invalid or Incomplete Measurements", s.invalidOrIncompleteMeasurementCount, "Missing/invalid height, weight, or rejected combine entries"],
  ];
  for (const r of overviewRows) ws.addRow(r);
  ws.addRow([]);

  addSectionHeader("2. Counts by Priority Category (Multi-Label)", ["Priority Code", "Category", "Athlete Count"]);
  for (const p of s.byPriority) ws.addRow([p.code, p.label, p.count]);
  ws.addRow([]);

  addSectionHeader("3. Counts by Winter Combine Schedule Division (Both Dec 30 & Dec 31)", [
    "Division",
    "Session Time Block",
    "Total in DB",
    "Selected for Invite",
    "Availability Confirmed",
    "Date Assigned",
    "Unconfirmed Date",
  ]);
  for (const d of s.byDivision) {
    ws.addRow([d.label, d.timeBlock, d.totalAthletes, d.selectedForInvite, d.availabilityConfirmed, d.dateAssigned, d.unconfirmedDate]);
  }
  ws.addRow([]);

  addSectionHeader("4. Counts by Grade (2nd–9th + Missing/Other)", [
    "Grade",
    "Total Athletes",
    "Complete 4 Tests",
    "Partially Missing (P6)",
    "Completely Missing (P5)",
    "Elite (P2)",
    "MVPs / Awards (P1)",
    "Verification Flagged (P4)",
  ]);
  for (const g of s.byGrade) {
    ws.addRow([g.gradeLabel, g.total, g.complete4Tests, g.partiallyMissing, g.completelyMissing, g.eliteCount, g.mvpCount, g.verificationCount]);
  }
  ws.addRow([]);

  addSectionHeader("5. MVPs & Awards Breakdown", ["Award Category", "Athlete Count"]);
  for (const aw of s.byAwardCategory) ws.addRow([aw.label, aw.count]);
  ws.addRow([]);

  addSectionHeader("6. Performance Verification Flags Breakdown", ["Flag Reason Category", "Athlete Count"]);
  for (const vf of s.byVerificationFlag) ws.addRow([vf.label, vf.count]);
  ws.addRow([]);

  addSectionHeader("7. Methodology & Policy Notes", ["Topic", "Details"]);
  ws.addRow(["Overall Combine Scoring", report.scoringMethodology]);
  ws.addRow([
    "Data Integrity Rule",
    "Missing values are explicitly marked as 'Missing' and are never estimated or fabricated. Flagged results are never auto-modified or deleted.",
  ]);
  ws.addRow([
    "Winter Combine Date Rule",
    "All four grade divisions (2nd–3rd, 4th–5th, 6th–7th, 8th–9th) are offered on both December 30 and December 31, 2026. Specific dates are not assigned until family availability is confirmed.",
  ]);

  ws.columns = [
    { width: 38 },
    { width: 28 },
    { width: 16 },
    { width: 18 },
    { width: 20 },
    { width: 16 },
    { width: 18 },
    { width: 20 },
  ];
}

/**
 * Builds the complete 9-sheet Winter Combine Audit Excel workbook (.xlsx).
 */
export async function buildAuditWorkbook(report: AuditReport): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "22 NEXT GEN";
  wb.created = new Date(report.generatedAt);

  const tableSections: Exclude<AuditExportSection, "summary">[] = [
    "complete",
    "elite",
    "mvps",
    "ranking",
    "verification",
    "missing_complete",
    "missing_partial",
    "master",
  ];

  for (const section of tableSections) {
    const { headers, rows } = buildSectionTable(report, section);
    styleTableSheet(wb, AUDIT_SHEET_NAMES[section], headers, rows);
  }

  buildSummarySheet(wb, report);

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}
