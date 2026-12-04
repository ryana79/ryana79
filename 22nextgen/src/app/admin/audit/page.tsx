import Link from "next/link";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminPageHeader, Notice, adminBtn } from "@/components/admin/ui";
import { AuditDashboard } from "@/components/admin/audit-dashboard";
import { WinterCombineDraftButton } from "@/components/admin/winter-combine-draft-button";
import { loadAuditInput } from "@/lib/audit/load";
import { runCombineAudit } from "@/lib/audit/engine";
import { WINTER_COMBINE_SLUG } from "@/lib/audit/constants";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  await requireCapability("athletes.manage");
  const supabase = await createClient();
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || "https://22nextgen.com";

  const [auditInput, winterEventRes] = await Promise.all([
    loadAuditInput(supabase, siteOrigin),
    supabase.from("events").select("id, status").eq("slug", WINTER_COMBINE_SLUG).maybeSingle(),
  ]);

  const report = runCombineAudit(auditInput);
  const winterEvent = winterEventRes.data;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Winter Combine Audit"
        description="Full-database athlete evaluation for the FREE December 30–31, 2026 Winter Combine. Analyzes every athlete across all database pages without modifying stored results."
        actions={
          <>
            <a href="/api/admin/audit/export?format=xlsx" className={adminBtn.primary}>
              <FileSpreadsheet className="size-4" />
              Download 9-Sheet Excel (.xlsx)
            </a>
            <a href="/api/admin/audit/export?format=csv&section=master" className={adminBtn.secondary}>
              <Download className="size-4" />
              Master List CSV
            </a>
            <WinterCombineDraftButton existingEventId={winterEvent?.id ?? null} />
          </>
        }
      />

      {report.summary.totalAthletes === 0 ? (
        <Notice tone="blue" title="Ready for Colin’s athlete & Turkey Bowl combine data">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              No athletes are in the database yet. Upload the athlete roster, Turkey Bowl combine results, and MVP/award tags via Imports — the 9-sheet audit and Winter Combine division lists populate automatically.
            </span>
            <Link href="/admin/imports" className={adminBtn.primary}>
              <Upload className="size-4" />
              Go to Imports
            </Link>
          </div>
        </Notice>
      ) : null}

      <AuditDashboard report={report} />
    </div>
  );
}
