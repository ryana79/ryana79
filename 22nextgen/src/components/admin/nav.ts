import { BarChart3, CalendarDays, ClipboardCheck, FileText, Gauge, Handshake, Import, Inbox, LayoutDashboard, ListOrdered, Newspaper, Settings, ShieldCheck, Sparkles, Users, ClipboardList } from "lucide-react";
import type { Capability } from "@/lib/permissions";

/**
 * Admin sidebar for Colin / staff. Groups and labels are plain English.
 * Order within each group is the visual order in the sidebar.
 */
export const ADMIN_NAV: { href: string; label: string; icon: typeof Gauge; capability: Capability; group: string }[] = [
  { href: "/admin", label: "Home", icon: LayoutDashboard, capability: "dashboard.view", group: "Overview" },

  { href: "/admin/athletes", label: "Athletes", icon: Users, capability: "athletes.view", group: "Athletes & Results" },
  { href: "/admin/imports", label: "Import spreadsheets", icon: Import, capability: "imports.manage", group: "Athletes & Results" },
  { href: "/admin/results", label: "Combine results", icon: Gauge, capability: "results.enter", group: "Athletes & Results" },
  { href: "/admin/audit", label: "Combine audit", icon: ClipboardCheck, capability: "athletes.manage", group: "Athletes & Results" },
  { href: "/admin/rankings", label: "Rankings", icon: ListOrdered, capability: "rankings.manage", group: "Athletes & Results" },

  { href: "/admin/events", label: "Events", icon: CalendarDays, capability: "events.manage", group: "Events" },
  { href: "/admin/registrations", label: "Registrations", icon: ClipboardList, capability: "registrations.view", group: "Events" },
  { href: "/admin/leads", label: "Leads", icon: Inbox, capability: "registrations.view", group: "Events" },

  { href: "/admin/news", label: "News", icon: Newspaper, capability: "news.manage", group: "Content" },
  { href: "/admin/sponsors", label: "Sponsors", icon: Handshake, capability: "sponsors.manage", group: "Content" },
  { href: "/admin/content", label: "Website copy", icon: FileText, capability: "content.manage", group: "Content" },

  { href: "/admin/memberships", label: "Memberships", icon: Sparkles, capability: "memberships.view", group: "Settings" },
  { href: "/admin/inquiries", label: "Messages", icon: Inbox, capability: "registrations.view", group: "Settings" },
  { href: "/admin/privacy", label: "Privacy requests", icon: ShieldCheck, capability: "privacy.manage", group: "Settings" },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, capability: "analytics.view", group: "Settings" },
  { href: "/admin/settings", label: "Admin settings", icon: Settings, capability: "settings.manage", group: "Settings" },
];

/** Stable group order for the sidebar (not inferred from first appearance alone). */
export const ADMIN_NAV_GROUPS = ["Overview", "Athletes & Results", "Events", "Content", "Settings"] as const;
