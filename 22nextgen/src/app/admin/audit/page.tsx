import Link from "next/link";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminPageHeader, Notice, adminBtn } from "@/components/admin/ui";
import { AuditDashboard } from "@/components/admin/audit-dashboard";
import { loadAuditInput } from "@/lib/audit/load";
import { runCombineAudit } from "@/lib/audit/engine";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  await requireCapability("athletes.manage");
  const supabase = await createClient();
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || "https://22nextgen.com";

  const auditInput = await loadAuditInput(supabase, siteOrigin);
  const report = runCombineAudit(auditInput);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Combine audit"
        description="Review every athlete in the database: Turkey Bowl results, awards, missing tests, and invite priorities. Stored scores are never changed automatically."
        actions={
          <div className="flex flex-wrap gap-2">
            <a href="/api/admin/audit/export?format=xlsx" className={adminBtn.primary}>
              <FileSpreadsheet className="size-4" />
              Download Excel
            </a>
            <a href="/api/admin/audit/export?format=csv&section=master" className={adminBtn.secondary}>
              <Download className="size-4" />
              Master list CSV
            </a>
          </div>
        }
      />

      {report.summary.totalAthletes === 0 ? (
        <Notice tone="blue" title="Upload athletes and combine results first">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              No athletes are in the database yet. Import the roster, Turkey Bowl combine results, and MVP/award tags under Imports — this audit fills in automatically.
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
