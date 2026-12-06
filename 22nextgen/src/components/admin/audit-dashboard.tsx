"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Download, ExternalLink, Loader2, Search, Trophy } from "lucide-react";
import { toast } from "sonner";
import {
  AUDIT_GRADES,
  CORE_TEST_META,
  gradeLabel,
  PRIORITY_DEFINITIONS,
  PRIORITY_ORDER,
  SCHEDULE_DIVISION_ORDER,
  SCHEDULE_DIVISIONS,
} from "@/lib/audit/constants";
import { formatCoreTestValue } from "@/lib/audit/engine";
import type {
  AuditedAthlete,
  AuditExportSection,
  AuditReport,
  AvailabilityStatus,
  InvitationStatus,
  PriorityCode,
  ScheduleDivisionKey,
} from "@/lib/audit/types";
import { updateWinterCombineInvitation } from "@/lib/actions/admin/audit";
import { formatHeight, formatWeight } from "@/lib/format";
import { Notice, Panel, StatCard, adminBtn } from "./ui";

const TABS: { id: AuditExportSection; label: string; shortLabel: string }[] = [
  { id: "master", label: "8. Master Invite List", shortLabel: "Master Invite" },
  { id: "complete", label: "1. Complete Database", shortLabel: "Complete DB" },
  { id: "elite", label: "2. Elite by Grade", shortLabel: "Elite (2nd–9th)" },
  { id: "mvps", label: "3. MVPs & Awards", shortLabel: "MVPs / Awards" },
  { id: "ranking", label: "4. Ranking Candidates", shortLabel: "Rankings" },
  { id: "verification", label: "5. Verification Needed", shortLabel: "Verification" },
  { id: "missing_complete", label: "6. Completely Missing", shortLabel: "Missing All" },
  { id: "missing_partial", label: "7. Partially Missing", shortLabel: "Missing Partial" },
  { id: "summary", label: "9. Summary", shortLabel: "Summary" },
];

const PRIORITY_TONE: Record<PriorityCode, string> = {
  P1: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  P2: "border-brand/40 bg-brand/15 text-[#8cc2ff]",
  P3: "border-emerald-500/40 bg-emerald-500/15 text-emerald-200",
  P4: "border-red-500/40 bg-red-500/15 text-red-200",
  P5: "border-purple-500/40 bg-purple-500/15 text-purple-200",
  P6: "border-sky-500/40 bg-sky-500/15 text-sky-200",
};

function PriorityPills({ priorities }: { priorities: PriorityCode[] }) {
  if (priorities.length === 0) return <span className="text-xs text-white/40">None</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {priorities.map((p) => (
        <span
          key={p}
          title={PRIORITY_DEFINITIONS[p].label}
          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${PRIORITY_TONE[p]}`}
        >
          {p}
        </span>
      ))}
    </div>
  );
}

function MissingVal({ value }: { value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "" || value === "Missing") {
    return <span className="text-xs italic text-amber-300/75">Missing</span>;
  }
  return <>{value}</>;
}

function InvitationEditor({ athlete }: { athlete: AuditedAthlete }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [invitationStatus, setInvitationStatus] = useState<InvitationStatus>(athlete.invitationStatus);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(athlete.availabilityStatus);
  const [assignedDate, setAssignedDate] = useState<string>(athlete.assignedDate ?? "");

  const canAssignDate = ["dec_30", "dec_31", "either"].includes(availabilityStatus);

  const onAvailabilityChange = (next: AvailabilityStatus) => {
    setAvailabilityStatus(next);
    if (next === "unconfirmed" || next === "unavailable") setAssignedDate("");
    else if (next === "dec_30" && assignedDate === "2026-12-31") setAssignedDate("");
    else if (next === "dec_31" && assignedDate === "2026-12-30") setAssignedDate("");
  };

  const dirty =
    invitationStatus !== athlete.invitationStatus ||
    availabilityStatus !== athlete.availabilityStatus ||
    (assignedDate || null) !== athlete.assignedDate;

  const save = () =>
    start(async () => {
      const res = await updateWinterCombineInvitation({
        athlete_id: athlete.athleteId,
        invitation_status: invitationStatus,
        availability_status: availabilityStatus,
        assigned_date: canAssignDate ? assignedDate : "",
        priority_categories: athlete.priorities,
        grade: athlete.grade,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Updated invite tracking for ${athlete.fullName}`);
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <select
        aria-label={`Invitation status for ${athlete.fullName}`}
        className="field h-8 w-28 px-2 text-xs"
        value={invitationStatus}
        onChange={(e) => setInvitationStatus(e.target.value as InvitationStatus)}
      >
        <option value="pending">Pending</option>
        <option value="invited">Invited</option>
        <option value="confirmed">Confirmed</option>
        <option value="declined">Declined</option>
        <option value="waitlisted">Waitlisted</option>
      </select>
      <select
        aria-label={`Availability for ${athlete.fullName}`}
        className="field h-8 w-36 px-2 text-xs"
        value={availabilityStatus}
        onChange={(e) => onAvailabilityChange(e.target.value as AvailabilityStatus)}
      >
        <option value="unconfirmed">Unconfirmed</option>
        <option value="dec_30">Avail: Dec 30</option>
        <option value="dec_31">Avail: Dec 31</option>
        <option value="either">Avail: Either Day</option>
        <option value="unavailable">Unavailable</option>
      </select>
      <select
        aria-label={`Assigned date for ${athlete.fullName}`}
        className="field h-8 w-32 px-2 text-xs disabled:opacity-45"
        value={canAssignDate ? assignedDate : ""}
        disabled={!canAssignDate}
        title={canAssignDate ? "Assign confirmed date" : "Confirm availability before assigning Dec 30 or Dec 31"}
        onChange={(e) => setAssignedDate(e.target.value)}
      >
        <option value="">Date TBD</option>
        {(availabilityStatus === "dec_30" || availabilityStatus === "either") && (
          <option value="2026-12-30">Dec 30, 2026</option>
        )}
        {(availabilityStatus === "dec_31" || availabilityStatus === "either") && (
          <option value="2026-12-31">Dec 31, 2026</option>
        )}
      </select>
      {dirty ? (
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="inline-flex h-8 items-center gap-1 rounded-md bg-brand px-2.5 text-xs font-semibold text-white hover:bg-[#3a91ff] disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          Save
        </button>
      ) : null}
    </div>
  );
}

function AthleteAuditTable({
  rows,
  mode,
}: {
  rows: AuditedAthlete[];
  mode: "complete" | "mvps" | "ranking" | "verification" | "missing_complete" | "missing_partial" | "master";
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-sm text-white/55">
        No athletes match the current filters in this view.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111113]">
      <table className="w-full min-w-[1180px] text-left text-xs">
        <thead className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-white/45">
          <tr>
            <th className="px-3 py-3 font-semibold">Athlete / ID / #</th>
            <th className="px-3 py-3 font-semibold">Grade / Class / Age</th>
            <th className="px-3 py-3 font-semibold">Pos / Team / Town</th>
            <th className="px-3 py-3 font-semibold">Ht / Wt</th>
            <th className="px-3 py-3 font-semibold">40 / Shuttle / Vert / Broad</th>
            <th className="px-3 py-3 font-semibold">Awards &amp; Ranking</th>
            <th className="px-3 py-3 font-semibold">Priorities &amp; Division</th>
            <th className="px-3 py-3 font-semibold">
              {mode === "verification"
                ? "Exact Verification Flags & Reevaluation"
                : mode === "missing_complete" || mode === "missing_partial"
                  ? "Missing Data & Tests Needed"
                  : "Reason for Selection & Reevaluation"}
            </th>
            {mode === "master" ? <th className="px-3 py-3 font-semibold">Invite tracking</th> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {rows.map((a) => (
            <tr key={a.athleteId} className="align-top hover:bg-white/[0.02]">
              <td className="px-3 py-3">
                <div className="flex items-center gap-1.5">
                  <Link href={`/admin/athletes/${a.athleteId}`} className="font-semibold text-white hover:text-brand">
                    {a.fullName}
                  </Link>
                  <a
                    href={a.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={a.profileUrl}
                    className="text-white/40 hover:text-brand"
                  >
                    <ExternalLink className="size-3" />
                  </a>
                </div>
                <div className="mt-0.5 text-[11px] text-white/45">
                  Combine #: <MissingVal value={a.combineNumber} />
                </div>
                <div className="font-mono text-[10px] text-white/30">{a.athleteId.slice(0, 8)}…</div>
              </td>
              <td className="px-3 py-3 whitespace-nowrap">
                <div><MissingVal value={a.grade !== null ? gradeLabel(a.grade) : null} /></div>
                <div className="text-white/50">Class: <MissingVal value={a.graduationClass} /></div>
                <div className="text-white/50">Age: <MissingVal value={a.age} /></div>
              </td>
              <td className="px-3 py-3">
                <div className="font-medium">
                  <MissingVal value={a.positions.length ? a.positions.join(" / ") : null} />
                </div>
                <div className="text-white/55"><MissingVal value={a.footballTeam} /></div>
                <div className="text-white/45"><MissingVal value={a.town} /></div>
              </td>
              <td className="px-3 py-3 whitespace-nowrap">
                <div><MissingVal value={formatHeight(a.heightIn)} /></div>
                <div className="text-white/55"><MissingVal value={formatWeight(a.weightLb)} /></div>
              </td>
              <td className="px-3 py-3 whitespace-nowrap tabular-nums">
                <div>40: <MissingVal value={formatCoreTestValue("forty_yard_dash", a.fortyYardDash)} /></div>
                <div>5-10-5: <MissingVal value={formatCoreTestValue("shuttle_5_10_5", a.shuttle5105)} /></div>
                <div>Vert: <MissingVal value={formatCoreTestValue("vertical_jump", a.verticalJump)} /></div>
                <div>Broad: <MissingVal value={formatCoreTestValue("broad_jump", a.broadJump)} /></div>
                {a.overallGradeRelativeScore !== null ? (
                  <div className="mt-1 text-[11px] font-semibold text-[#8cc2ff]">
                    Composite: {a.overallGradeRelativeScore.toFixed(1)}/100 (#{a.overallGradeRank})
                  </div>
                ) : null}
              </td>
              <td className="px-3 py-3 max-w-[200px]">
                {a.awards.length ? (
                  <ul className="space-y-0.5 text-amber-200">
                    {a.awards.map((aw, i) => (
                      <li key={i}>{aw.label} <span className="text-white/45">({aw.categoryLabel})</span></li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-white/40">No awards</span>
                )}
                {a.existingRankings.length ? (
                  <div className="mt-1 text-emerald-300">
                    {a.existingRankings.map((r) => `${r.title} (#${r.rank})`).join("; ")}
                  </div>
                ) : null}
              </td>
              <td className="px-3 py-3">
                <PriorityPills priorities={a.priorities} />
                <div className="mt-1.5 text-[11px] font-medium text-white/80">{a.scheduleDivisionLabel}</div>
                <div className="text-[11px] text-white/45">{a.sessionTimeBlock}</div>
                {a.assignedDate ? (
                  <div className="mt-0.5 text-[11px] text-emerald-300">Assigned: {a.assignedDate}</div>
                ) : (
                  <div className="mt-0.5 text-[11px] text-white/40">Date: TBD (Unconfirmed)</div>
                )}
              </td>
              <td className="px-3 py-3 max-w-[320px] space-y-1">
                {mode === "verification" ? (
                  <>
                    {a.verificationFlags.map((f, i) => (
                      <p key={i} className="text-red-200">
                        <span className="font-semibold">[{f.test}]</span> {f.reason}
                      </p>
                    ))}
                  </>
                ) : mode === "missing_complete" || mode === "missing_partial" ? (
                  <>
                    {a.missingDataIssues.map((issue, i) => (
                      <p key={i} className="text-amber-200/90">{issue}</p>
                    ))}
                  </>
                ) : (
                  <>
                    {a.selectionReasons.length ? (
                      a.selectionReasons.map((r, i) => <p key={i} className="text-white/80">{r}</p>)
                    ) : (
                      <p className="text-white/40">Complete profile, no flags</p>
                    )}
                  </>
                )}
                {a.testsRequiringReevaluation.length ? (
                  <p className="pt-1 text-[11px] text-[#8cc2ff]">
                    <span className="font-semibold">Reevaluate:</span> {a.testsRequiringReevaluation.join(", ")}
                  </p>
                ) : null}
              </td>
              {mode === "master" ? (
                <td className="px-3 py-3">
                  <InvitationEditor athlete={a} />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AuditDashboard({ report }: { report: AuditReport }) {
  const [activeTab, setActiveTab] = useState<AuditExportSection>("master");
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [divisionFilter, setDivisionFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [eliteGrade, setEliteGrade] = useState<string>("all");

  const filterAthletes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (list: AuditedAthlete[]) =>
      list.filter((a) => {
        if (gradeFilter !== "all") {
          if (gradeFilter === "missing") {
            if (a.grade !== null && a.grade >= 2 && a.grade <= 9) return false;
          } else if (a.grade !== Number(gradeFilter)) {
            return false;
          }
        }
        if (divisionFilter !== "all" && a.scheduleDivision !== divisionFilter) return false;
        if (priorityFilter !== "all" && !a.priorities.includes(priorityFilter as PriorityCode)) return false;
        if (q) {
          const hay = [
            a.fullName,
            a.athleteId,
            a.combineNumber ?? "",
            a.footballTeam ?? "",
            a.town ?? "",
            a.positions.join(" "),
            a.awards.map((aw) => aw.label).join(" "),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [search, gradeFilter, divisionFilter, priorityFilter]);

  const filteredByTab = useMemo(
    () => ({
      complete: filterAthletes(report.athletes),
      mvps: filterAthletes(report.mvpsAndAwardWinners),
      ranking: filterAthletes(report.rankingCandidates),
      verification: filterAthletes(report.verificationCandidates),
      missing_complete: filterAthletes(report.completelyMissingResults),
      missing_partial: filterAthletes(report.partiallyMissingResults),
      master: filterAthletes(report.masterPriorityList),
    }),
    [filterAthletes, report],
  );

  const s = report.summary;
  const activeTabMeta = TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="space-y-6">
      {/* Top KPI summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <StatCard label="Total Athletes" value={s.totalAthletes} hint="Full DB analyzed" />
        <StatCard label="Master Invite List" value={s.masterInvitationCount} hint="Unique P1–P6" />
        <StatCard label="P1 MVPs / Awards" value={s.mvpAndAwardWinnerCount} hint="All award winners" />
        <StatCard label="P2 Elite Performers" value={s.elitePerformerCount} hint={`${s.multiCategoryStandoutCount} multi-category`} />
        <StatCard label="P4 Verification" value={s.verificationFlaggedCount} hint="Results untouched" />
        <StatCard label="P5 Missing All" value={s.completelyMissingAthletes} hint="0 of 4 tests" />
        <StatCard label="P6 Missing Partial" value={s.partiallyMissingAthletes} hint="1–3 of 4 tests" />
      </div>

      {/* Optional invite scheduling by grade division (tracking only — no public event is created here) */}
      <Panel
        title="Invite scheduling by grade division"
        description="Optional tracking for Dec 30 / Dec 31 availability. Click a division to filter the tables below. This does not create or publish an event."
      >
        <div className="mb-4">
          <Notice tone="amber" title="Do not auto-assign December 30 vs December 31">
            Athletes are grouped into their grade division and session window only. Specific dates remain unassigned until family availability is confirmed.
          </Notice>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {s.byDivision.map((d) => {
            const active = divisionFilter === d.division;
            return (
              <button
                key={d.division}
                type="button"
                onClick={() => setDivisionFilter(active ? "all" : d.division)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active ? "border-brand bg-brand/15" : "border-white/[0.08] bg-white/[0.02] hover:border-white/25"
                }`}
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-white/85">{d.label}</div>
                <div className="mt-0.5 text-xs text-[#8cc2ff]">{d.timeBlock}</div>
                <div className="mt-2 font-display text-3xl font-extrabold">{d.selectedForInvite}</div>
                <div className="mt-0.5 text-[11px] text-white/45">
                  selected · {d.totalAthletes} total · {d.dateAssigned} date assigned
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-[#111113] p-3">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search athletes</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, combine #, athlete ID, team, town, award…"
            className="field pl-9"
          />
        </label>
        <select
          aria-label="Filter by grade"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="field h-10 w-auto"
        >
          <option value="all">All grades</option>
          {AUDIT_GRADES.map((g) => (
            <option key={g} value={String(g)}>
              {gradeLabel(g)}
            </option>
          ))}
          <option value="missing">Missing / Other grade</option>
        </select>
        <select
          aria-label="Filter by division"
          value={divisionFilter}
          onChange={(e) => setDivisionFilter(e.target.value as ScheduleDivisionKey | "all")}
          className="field h-10 w-auto"
        >
          <option value="all">All divisions</option>
          {SCHEDULE_DIVISION_ORDER.map((k) => (
            <option key={k} value={k}>
              {SCHEDULE_DIVISIONS[k].label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="field h-10 w-auto"
        >
          <option value="all">All priorities (P1–P6)</option>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_DEFINITIONS[p].label}
            </option>
          ))}
        </select>
        {(search || gradeFilter !== "all" || divisionFilter !== "all" || priorityFilter !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setGradeFilter("all");
              setDivisionFilter("all");
              setPriorityFilter("all");
            }}
            className={adminBtn.secondary}
          >
            Reset
          </button>
        )}
      </div>

      {/* 9-Tab Navigation */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Audit sections">
        {TABS.map((t) => {
          const count =
            t.id === "summary"
              ? null
              : t.id === "elite"
                ? report.summary.elitePerformerCount
                : filteredByTab[t.id].length;
          const selected = activeTab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                selected
                  ? "border-brand bg-brand/20 text-white"
                  : "border-white/15 bg-[#111113] text-white/65 hover:text-white"
              }`}
            >
              <span>{t.shortLabel}</span>
              {count !== null ? (
                <span className="rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] tabular-nums">{count}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <Panel
        title={activeTabMeta.label}
        description={
          activeTab === "verification"
            ? "Read-only anomaly detection. Flagged measurements are NEVER auto-modified or deleted."
            : activeTab === "master"
              ? "Deduplicated master priority list (P1–P6). Confirm availability before assigning Dec 30 or Dec 31."
              : activeTab === "elite"
                ? report.scoringMethodology
                : undefined
        }
        actions={
          <a
            href={`/api/admin/audit/export?format=csv&section=${activeTab}`}
            className={adminBtn.secondary}
          >
            <Download className="size-4" />
            Download {activeTabMeta.shortLabel} CSV
          </a>
        }
      >
        {activeTab === "elite" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEliteGrade("all")}
                className={`rounded-md border px-3 py-1 text-xs ${eliteGrade === "all" ? "border-brand bg-brand/20 text-white" : "border-white/15 text-white/60 hover:text-white"}`}
              >
                All Grades (2nd–9th)
              </button>
              {AUDIT_GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setEliteGrade(String(g))}
                  className={`rounded-md border px-3 py-1 text-xs ${eliteGrade === String(g) ? "border-brand bg-brand/20 text-white" : "border-white/15 text-white/60 hover:text-white"}`}
                >
                  {gradeLabel(g)}
                </button>
              ))}
            </div>

            {report.eliteByGrade
              .filter((g) => eliteGrade === "all" || String(g.grade) === eliteGrade)
              .map((g) => (
                <div key={g.grade} className="space-y-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                    <div>
                      <h3 className="font-display text-2xl font-bold uppercase tracking-wide">{g.gradeLabel}</h3>
                      <p className="text-xs text-white/50">
                        {g.athleteCount} athlete(s) in grade · {g.completeFourTestCount} with all 4 combine tests
                      </p>
                    </div>
                    {g.multiCategoryStandouts.length > 0 ? (
                      <div className="flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
                        <Trophy className="size-3.5" />
                        {g.multiCategoryStandouts.length} multi-category standout(s)
                      </div>
                    ) : null}
                  </div>

                  {g.athleteCount === 0 ? (
                    <p className="text-xs text-white/45">No athletes recorded in {g.gradeLabel} yet.</p>
                  ) : (
                    <>
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        {(
                          [
                            ["Top 5 — 40-Yard Dash", "forty_yard_dash", g.top5FortyYard],
                            ["Top 5 — 5-10-5 Shuttle", "shuttle_5_10_5", g.top5Shuttle],
                            ["Top 5 — Vertical Jump", "vertical_jump", g.top5Vertical],
                            ["Top 5 — Broad Jump", "broad_jump", g.top5Broad],
                          ] as const
                        ).map(([title, slug, entries]) => (
                          <div key={slug} className="rounded-lg border border-white/[0.07] bg-[#111113] p-3">
                            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/70">{title}</h4>
                            {entries.length === 0 ? (
                              <p className="text-xs text-white/40">No {CORE_TEST_META[slug].name} results.</p>
                            ) : (
                              <ol className="space-y-1.5 text-xs">
                                {entries.map((e) => {
                                  const a = report.athletesById[e.athleteId];
                                  return (
                                    <li key={e.athleteId} className="flex items-center justify-between gap-2">
                                      <span className="truncate">
                                        <span className="mr-1.5 font-semibold text-brand">#{e.rank}</span>
                                        <Link href={`/admin/athletes/${e.athleteId}`} className="hover:text-brand">
                                          {a?.fullName ?? e.athleteId}
                                        </Link>
                                        {a?.isMultiCategoryStandout ? (
                                          <span className="ml-1 text-[10px] text-amber-300" title="Multi-category standout">★</span>
                                        ) : null}
                                      </span>
                                      <span className="shrink-0 font-mono tabular-nums text-white/85">
                                        {formatCoreTestValue(slug, e.value)}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ol>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-lg border border-white/[0.07] bg-[#111113] p-3">
                          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                            Top 10 Overall (Grade-Relative 4-Test Composite)
                          </h4>
                          {g.top10Overall.length === 0 ? (
                            <p className="text-xs text-white/40">
                              No athletes in {g.gradeLabel} have all 4 tests recorded yet (missing tests are never fabricated).
                            </p>
                          ) : (
                            <ol className="space-y-1.5 text-xs">
                              {g.top10Overall.map((e) => {
                                const a = report.athletesById[e.athleteId];
                                return (
                                  <li key={e.athleteId} className="flex items-center justify-between gap-2">
                                    <span>
                                      <span className="mr-1.5 font-semibold text-brand">#{e.rank}</span>
                                      <Link href={`/admin/athletes/${e.athleteId}`} className="font-medium hover:text-brand">
                                        {a?.fullName ?? e.athleteId}
                                      </Link>
                                      {a?.positions.length ? (
                                        <span className="ml-1.5 text-white/45">({a.positions.join("/")})</span>
                                      ) : null}
                                    </span>
                                    <span className="font-mono tabular-nums text-emerald-300">
                                      {e.compositeScore.toFixed(1)} / 100
                                    </span>
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </div>

                        <div className="rounded-lg border border-white/[0.07] bg-[#111113] p-3">
                          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                            Multi-Category Standouts (Top 5 in 2+ Tests)
                          </h4>
                          {g.multiCategoryStandouts.length === 0 ? (
                            <p className="text-xs text-white/40">None identified in {g.gradeLabel}.</p>
                          ) : (
                            <ul className="space-y-1.5 text-xs">
                              {g.multiCategoryStandouts.map((m) => {
                                const a = report.athletesById[m.athleteId];
                                return (
                                  <li key={m.athleteId}>
                                    <Link href={`/admin/athletes/${m.athleteId}`} className="font-semibold text-amber-200 hover:text-brand">
                                      {a?.fullName ?? m.athleteId}
                                    </Link>
                                    <span className="ml-1.5 text-white/60">— {m.categories.join(", ")}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
          </div>
        ) : activeTab === "summary" ? (
          <div className="space-y-6 text-xs">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
                <table className="w-full text-left">
                  <thead className="border-b border-white/[0.08] bg-white/[0.03] text-[11px] uppercase text-white/50">
                    <tr>
                      <th className="px-3 py-2">Priority Category</th>
                      <th className="px-3 py-2 text-right">Athletes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {s.byPriority.map((p) => (
                      <tr key={p.code}>
                        <td className="px-3 py-2 font-medium">{p.label}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{p.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
                <table className="w-full text-left">
                  <thead className="border-b border-white/[0.08] bg-white/[0.03] text-[11px] uppercase text-white/50">
                    <tr>
                      <th className="px-3 py-2">Award Category</th>
                      <th className="px-3 py-2 text-right">Athletes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {s.byAwardCategory.map((aw) => (
                      <tr key={aw.category}>
                        <td className="px-3 py-2">{aw.label}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{aw.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full text-left">
                <thead className="border-b border-white/[0.08] bg-white/[0.03] text-[11px] uppercase text-white/50">
                  <tr>
                    <th className="px-3 py-2">Grade</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Complete (4/4)</th>
                    <th className="px-3 py-2 text-right">Partial (P6)</th>
                    <th className="px-3 py-2 text-right">Missing All (P5)</th>
                    <th className="px-3 py-2 text-right">Elite (P2)</th>
                    <th className="px-3 py-2 text-right">MVPs (P1)</th>
                    <th className="px-3 py-2 text-right">Verify (P4)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {s.byGrade.map((g) => (
                    <tr key={g.gradeKey}>
                      <td className="px-3 py-2 font-medium">{g.gradeLabel}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.total}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.complete4Tests}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.partiallyMissing}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.completelyMissing}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.eliteCount}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.mvpCount}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{g.verificationCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
                <table className="w-full text-left">
                  <thead className="border-b border-white/[0.08] bg-white/[0.03] text-[11px] uppercase text-white/50">
                    <tr>
                      <th className="px-3 py-2">Verification Flag Reason</th>
                      <th className="px-3 py-2 text-right">Athletes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {s.byVerificationFlag.map((vf) => (
                      <tr key={vf.code}>
                        <td className="px-3 py-2">{vf.label}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{vf.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 rounded-lg border border-white/[0.08] bg-white/[0.02] p-4">
                <h4 className="font-semibold uppercase tracking-wider text-white/80">Missing Profile &amp; Measurement Breakdown</h4>
                <ul className="space-y-1.5 text-white/70">
                  <li>Missing Grade: <strong className="text-white">{s.missingGradeCount}</strong></li>
                  <li>Missing Position: <strong className="text-white">{s.missingPositionCount}</strong></li>
                  <li>Invalid / Incomplete Measurements (Height, Weight, or Rejected Tests): <strong className="text-white">{s.invalidOrIncompleteMeasurementCount}</strong></li>
                </ul>
                <div className="border-t border-white/[0.06] pt-3">
                  <h4 className="mb-1 font-semibold uppercase tracking-wider text-white/80">Composite Scoring Methodology</h4>
                  <p className="text-white/60 leading-relaxed">{report.scoringMethodology}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {activeTab === "verification" ? (
              <Notice tone="amber" title="Read-only verification audit">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="size-4 shrink-0" />
                  Stored combine results are never automatically changed or deleted. Use this list to re-test athletes, then record verified corrections under Combine results.
                </span>
              </Notice>
            ) : null}
            <AthleteAuditTable rows={filteredByTab[activeTab]} mode={activeTab} />
          </div>
        )}
      </Panel>
    </div>
  );
}
