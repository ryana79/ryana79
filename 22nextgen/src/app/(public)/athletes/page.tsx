import type { Metadata } from "next";
import Link from "next/link";
import { Search, UserRoundCheck, Wrench } from "lucide-react";
import { AthleteCard } from "@/components/site/cards";
import { EmptyState, PageHero, Section } from "@/components/site/section";
import { Btn, ButtonLink } from "@/components/site/btn";
import { getBestMetrics, searchAthletes } from "@/lib/data/public";
import { getPublicSettings } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Athlete Directory",
  description: "Search approved public 22 NEXT GEN athlete profiles by name and town. Profiles are published only with parental consent.",
  alternates: { canonical: "/athletes" },
};

type SP = Promise<{ q?: string; sort?: string; page?: string }>;

export default async function AthletesPage({ searchParams }: { searchParams: SP }) {
  const settings = await getPublicSettings();
  if (settings.resultsMaintenance.enabled) {
    return (
      <>
        <PageHero eyebrow="Under Maintenance" title="Athlete Directory" description="Player cards and combine results are currently being updated." />
        <Section className="!pt-10">
          <EmptyState
            icon={<Wrench className="size-6" />}
            title="Under Maintenance"
            description={settings.resultsMaintenance.message}
            action={<ButtonLink href="/events/turkey-bowl" size="sm" variant="outline">Back to Turkey Bowl</ButtonLink>}
          />
        </Section>
      </>
    );
  }

  const sp = await searchParams;
  const sort = sp.sort === "newest" ? "newest" : "name";
  const page = sp.page && /^\d+$/.test(sp.page) ? Math.min(Number(sp.page), 500) : 1;
  const result = await searchAthletes({ q: sp.q?.slice(0, 60), sort, page });
  const metrics = await getBestMetrics(result.athletes.map((a) => a.id));
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const filtered = Boolean(sp.q);

  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    if (sp.q) q.set("q", sp.q);
    if (sort !== "name") q.set("sort", sort);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/athletes?${s}` : "/athletes";
  };

  return (
    <>
      <PageHero eyebrow="Get Discovered" title="Athlete Directory" description="Approved public profiles only. Search by athlete name or town." />
      <Section className="!pt-10">
        <form method="get" action="/athletes" className="mb-8 flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row" role="search" aria-label="Search athletes">
          <label className="relative flex-1">
            <span className="sr-only">Search by name or town</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
            <input name="q" defaultValue={sp.q ?? ""} placeholder="Search by name or town" className="field pl-9" maxLength={60} />
          </label>
          <div className="flex gap-2">
            <label className="flex-1 sm:flex-initial">
              <span className="sr-only">Sort</span>
              <select name="sort" defaultValue={sort} className="field">
                <option value="name">Name A–Z</option>
                <option value="newest">Newest</option>
              </select>
            </label>
            <Btn type="submit" size="sm" className="h-10">Search</Btn>
          </div>
        </form>

        <p className="mb-5 text-sm text-white/50" aria-live="polite">{result.total} {result.total === 1 ? "athlete" : "athletes"}{filtered ? " match your search" : ""}</p>

        {result.athletes.length ? (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{result.athletes.map((a) => <AthleteCard key={a.id} athlete={a} metrics={metrics.get(a.id)} />)}</div>
            {pages > 1 ? (
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
                {page > 1 ? <ButtonLink href={pageHref(page - 1)} variant="outline" size="sm" rel="prev">Previous</ButtonLink> : null}
                <span className="px-3 text-sm text-white/60">Page {page} of {pages}</span>
                {page < pages ? <ButtonLink href={pageHref(page + 1)} variant="outline" size="sm" rel="next">Next</ButtonLink> : null}
              </nav>
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={<UserRoundCheck className="size-6" />}
            title={filtered ? "No athletes match that search" : "No public athlete profiles yet"}
            description={filtered ? "Try searching a different name or town." : "Profiles appear here after parental consent is recorded and the profile is approved."}
            action={filtered ? <Link href="/athletes" className="text-sm font-semibold text-brand underline underline-offset-4">Clear search</Link> : <ButtonLink href="/register" size="sm">Create Athlete Profile</ButtonLink>}
          />
        )}
      </Section>
    </>
  );
}
