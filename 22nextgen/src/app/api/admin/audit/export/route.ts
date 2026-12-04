import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { loadAuditInput } from "@/lib/audit/load";
import { runCombineAudit } from "@/lib/audit/engine";
import { buildAuditCsv, buildAuditWorkbook } from "@/lib/audit/export";
import type { AuditExportSection } from "@/lib/audit/types";

export const dynamic = "force-dynamic";

const VALID_SECTIONS: readonly AuditExportSection[] = [
  "complete",
  "elite",
  "mvps",
  "ranking",
  "verification",
  "missing_complete",
  "missing_partial",
  "master",
  "summary",
] as const;

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!can(user.roles, "athletes.manage")) return NextResponse.json({ error: "Not permitted." }, { status: 403 });

  const sp = request.nextUrl.searchParams;
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const rawSection = sp.get("section") ?? "master";
  const section: AuditExportSection = (VALID_SECTIONS as readonly string[]).includes(rawSection)
    ? (rawSection as AuditExportSection)
    : "master";

  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin || "https://22nextgen.com";
  const stamp = new Date().toISOString().slice(0, 10);

  try {
    const supabase = await createClient();
    const input = await loadAuditInput(supabase, siteOrigin);
    const report = runCombineAudit(input);

    await supabase.rpc("write_audit", {
      p_action: "export",
      p_entity_type: "winter_combine_audit",
      p_entity_id: format === "xlsx" ? "xlsx-9-sheets" : `csv-${section}`,
      p_summary: `Exported Winter Combine audit (${format}${format === "csv" ? `:${section}` : ""}, ${report.summary.totalAthletes} athletes)`,
      p_metadata: {
        format,
        section: format === "csv" ? section : "all_9_sheets",
        total_athletes: report.summary.totalAthletes,
        master_invite_count: report.summary.masterInvitationCount,
      },
    });

    if (format === "csv") {
      const csv = buildAuditCsv(report, section);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="22nextgen-winter-combine-audit-${section}-${stamp}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const bytes = await buildAuditWorkbook(report);
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="22nextgen-winter-combine-audit-${stamp}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[audit/export]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Audit export failed." }, { status: 500 });
  }
}
