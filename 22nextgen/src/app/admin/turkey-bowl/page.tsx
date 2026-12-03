import Link from "next/link";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminPageHeader, Notice, adminBtn } from "@/components/admin/ui";
import { CardPhoto } from "@/components/admin/card-photo";
import { formatHeight, formatWeight } from "@/lib/format";
import { TURKEY_BOWL_SLUG } from "@/lib/events/turkey-bowl";

export const dynamic = "force-dynamic";

type Answers = { shirt_size?: string; age?: string; photo_url?: string; warnings?: string };
type Athlete = { id: string; height_in: number | null; weight_lb: number | null; primary_position: string | null; secondary_position: string | null; town: string | null; team: string | null; current_grade: number | null };
type Registration = {
  id: string;
  participant_first_name: string | null;
  participant_last_name: string | null;
  grade: number | null;
  team: string | null;
  answers: Answers | null;
  athlete_id: string | null;
  athletes: Athlete | Athlete[] | null;
};

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function TurkeyBowlCardsPage({ searchParams }: { searchParams: Promise<{ q?: string; gap?: string }> }) {
  await requireCapability("registrations.view");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const gap = sp.gap === "1";
  const supabase = await createClient();
  const event = await supabase.from("events").select("id, title").eq("slug", TURKEY_BOWL_SLUG).maybeSingle();
  const rows = event.data
    ? await supabase.from("event_registrations").select("id, participant_first_name, participant_last_name, grade, team, answers, athlete_id, athletes(id, height_in, weight_lb, primary_position, secondary_position, town, team, current_grade)").eq("event_id", event.data.id).order("participant_last_name").order("participant_first_name")
    : { data: [] };
  const all = (rows.data ?? []) as unknown as Registration[];
  const cards = all.filter((row) => {
    const name = `${row.participant_first_name ?? ""} ${row.participant_last_name ?? ""}`.toLowerCase();
    if (q && !name.includes(q)) return false;
    if (!gap) return true;
    const athlete = one(row.athletes);
    return !row.answers?.photo_url || !athlete?.height_in || !athlete?.primary_position || !(athlete.team || row.team);
  });
  const withPhoto = all.filter((row) => row.answers?.photo_url).length;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Turkey Bowl cards"
        description="Player cards from the 2026 registration export. These profiles are private drafts. They are not on the public athlete directory."
        actions={<Link href="/admin/registrations" className={adminBtn.secondary}>All registrations</Link>}
      />
      {!event.data ? <Notice tone="amber" title="Turkey Bowl is not in the database yet">The event record has to exist before cards can be attached to it.</Notice> : null}
      <p className="text-sm text-white/60">{all.length} cards · {withPhoto} with a photo · {all.length - withPhoto} still need a photo</p>
      <form className="flex flex-wrap gap-2" action="/admin/turkey-bowl">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search athlete name" className="field h-10 max-w-xs" />
        <label className="flex items-center gap-2 text-sm text-white/70"><input type="checkbox" name="gap" value="1" defaultChecked={gap} /> Missing photo, size, position, or team</label>
        <button className={adminBtn.secondary}>Filter</button>
      </form>
      {cards.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((row) => {
            const athlete = one(row.athletes);
            const name = [row.participant_first_name, row.participant_last_name].filter(Boolean).join(" ");
            const position = [athlete?.primary_position, athlete?.secondary_position].filter(Boolean).join(" / ");
            const team = athlete?.team || row.team;
            const town = athlete?.town;
            const grade = athlete?.current_grade ?? row.grade;
            return (
              <li key={row.id} className="card-surface overflow-hidden">
                <div className="grid grid-cols-[7.5rem_minmax(0,1fr)]">
                  <CardPhoto src={row.answers?.photo_url ?? null} />
                  <div className="flex min-w-0 flex-col gap-1 p-3">
                    <p className="font-display text-xl font-extrabold uppercase leading-none">{name}</p>
                    <p className="text-sm text-brand">{position || "Position not read"}</p>
                    <p className="truncate text-xs text-white/60">{[team, town].filter(Boolean).join(" · ") || "Team not read"}</p>
                    <p className="text-xs text-white/55">{[formatHeight(athlete?.height_in), formatWeight(athlete?.weight_lb), grade ? `Grade ${grade}` : null, row.answers?.shirt_size].filter(Boolean).join(" · ") || "Size not read"}</p>
                    {row.answers?.warnings ? <p className="line-clamp-2 text-[11px] text-amber-200/80">{row.answers.warnings}</p> : null}
                    <div className="mt-auto flex gap-3 pt-2 text-xs">
                      {athlete ? <Link href={`/admin/athletes/${athlete.id}`} className="text-brand hover:underline">Athlete record</Link> : null}
                      <Link href={`/admin/registrations/${row.id}`} className="text-white/50 hover:underline">Registration</Link>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-white/50">No Turkey Bowl cards yet.</p>}
    </div>
  );
}
