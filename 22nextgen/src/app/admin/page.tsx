import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardCheck, Import, Users } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { AdminPageHeader, Notice, Panel, StatCard, StatusBadge, adminBtn } from "@/components/admin/ui";
import { formatPublishedDate, todayInNJ } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const user = await requireCapability("dashboard.view");
  const supabase = await createClient();
  const today = todayInNJ();
  const head = (table: string) => supabase.from(table).select("id", { count: "exact", head: true });
  const n = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const admin = can(user.roles, "athletes.manage");
  const zero = Promise.resolve(0);
  const [athletes, publicAthletes, pendingReview, upcoming, drafts, registrations, needsReview, unverified, articles, sponsors, newInquiries, openRequests] = await Promise.all([
    n(head("athletes")),
    n(head("athletes").eq("public_visibility", true)),
    n(head("athletes").eq("profile_status", "pending_review")),
    n(head("events").eq("status", "published").gte("event_date", today)),
    n(head("events").eq("status", "draft")),
    admin ? n(head("event_registrations")) : zero,
    admin ? n(head("event_registrations").eq("review_status", "needs_review")) : zero,
    n(head("combine_results").eq("verification_status", "unverified").eq("is_current", true)),
    n(head("articles").eq("status", "published")),
    n(head("sponsors").eq("active", true)),
    admin ? n(head("inquiries").eq("status", "new")) : zero,
    admin ? n(head("data_requests").in("status", ["received", "verifying", "in_progress"])) : zero,
  ]);
  const [recentImports, recentEvents] = await Promise.all([
    admin ? supabase.from("import_batches").select("id, filename, status, row_count, created_at").order("created_at", { ascending: false }).limit(5) : Promise.resolve({ data: [] }),
    supabase.from("events").select("id, title, status, event_date").order("updated_at", { ascending: false }).limit(5),
  ]);

  const todo: { label: string; href: string; n: number; hint: string }[] = [
    { label: "Athletes waiting for review", hint: "Approve or send back profiles", href: "/admin/athletes?status=pending_review", n: pendingReview },
    { label: "Registrations to match", hint: "Link signups to athlete records", href: "/admin/registrations?review=needs_review", n: needsReview },
    { label: "Results to verify", hint: "Confirm combine times before they publish", href: "/admin/results?status=unverified", n: unverified },
    { label: "New messages", hint: "Contact and partner form inbox", href: "/admin/inquiries", n: newInquiries },
    { label: "Privacy requests", hint: "Open data / deletion requests", href: "/admin/privacy", n: openRequests },
  ].filter((t) => t.n > 0);

  const shortcuts = [
    admin ? { href: "/admin/imports", label: "Import a spreadsheet", icon: Import, hint: "Athletes, results, awards" } : null,
    admin ? { href: "/admin/audit", label: "Open combine audit", icon: ClipboardCheck, hint: "Turkey Bowl review & priorities" } : null,
    { href: "/admin/athletes", label: "Browse athletes", icon: Users, hint: `${athletes} total · ${publicAthletes} public` },
    { href: "/admin/events", label: "Manage events", icon: CalendarDays, hint: `${upcoming} upcoming · ${drafts} draft` },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Users; hint: string }[];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Home"
        description={`Welcome back${user.email ? ` — ${user.email}` : ""}. Start with anything that needs attention, then jump to the tools you use most.`}
      />

      {todo.length ? (
        <Panel title="Needs attention" description="Clear these first — each item links straight to the work.">
          <ul className="grid gap-2 sm:grid-cols-2">
            {todo.map((t) => (
              <li key={t.label}>
                <Link
                  href={t.href}
                  className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 transition hover:border-brand/50 hover:bg-brand/[0.08]"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-white">{t.label}</span>
                    <span className="mt-0.5 block text-xs text-white/50">{t.hint}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="font-display text-2xl font-bold text-brand">{t.n}</span>
                    <ArrowRight className="size-4 text-white/35" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <Notice tone="green">Nothing needs attention right now.</Notice>
      )}

      <Panel title="Quick links" description="Common next steps.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 transition hover:border-brand/40 hover:bg-brand/[0.06]"
            >
              <s.icon className="mt-0.5 size-4 shrink-0 text-brand" />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">{s.label}</span>
                <span className="mt-0.5 block text-xs text-white/45">{s.hint}</span>
              </span>
            </Link>
          ))}
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Athletes" value={athletes} hint={`${publicAthletes} public`} href="/admin/athletes" />
        <StatCard label="Upcoming events" value={upcoming} hint={`${drafts} draft`} href="/admin/events" />
        {admin ? <StatCard label="Registrations" value={registrations} href="/admin/registrations" /> : null}
        <StatCard label="News articles" value={articles} href="/admin/news" />
        <StatCard label="Sponsors" value={sponsors} href="/admin/sponsors" />
        <StatCard label="Unverified results" value={unverified} href="/admin/results?status=unverified" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Recent events" actions={<Link href="/admin/events/new" className={adminBtn.secondary}>New event</Link>}>
          {(recentEvents.data ?? []).length ? (
            <ul className="divide-y divide-white/[0.06] text-sm">
              {(recentEvents.data ?? []).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/admin/events/${e.id}`} className="min-w-0 truncate hover:text-brand">
                    {e.title}
                  </Link>
                  <StatusBadge status={e.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-white/50">No events yet.</p>
          )}
        </Panel>
        {admin ? (
          <Panel title="Recent imports" actions={<Link href="/admin/imports" className={adminBtn.secondary}>Import</Link>}>
            {(recentImports.data ?? []).length ? (
              <ul className="divide-y divide-white/[0.06] text-sm">
                {(recentImports.data ?? []).map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                    <Link href={`/admin/imports/${b.id}`} className="min-w-0 truncate hover:text-brand">
                      {b.filename} <span className="text-white/40">· {b.row_count} rows · {formatPublishedDate(b.created_at)}</span>
                    </Link>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-white/50">No imports yet.</p>
            )}
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
