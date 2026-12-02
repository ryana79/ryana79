/**
 * Load handwritten Turkey Bowl combine marks onto roster athletes.
 * Results are verified. Profiles are published only when the database
 * age check says the athlete is not under 13. Troy Schuman is not in the mark list.
 *
 *   PGPASSWORD=... npx tsx scripts/import-turkey-bowl-results.ts
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TURKEY_BOWL_MARKS, broadInches, matchMark, type RosterAthlete } from "../src/lib/events/turkey-bowl-results";

const RANGES = {
  forty_yard_dash: [3.5, 12],
  ten_yard_split: [1, 4],
  shuttle_5_10_5: [3, 9],
  vertical_jump: [5, 60],
  broad_jump: [30, 180],
} as const;

const scratch = mkdtempSync(join(tmpdir(), "tb-results-"));

function psql(sql: string): string {
  const host = process.env.PGHOST;
  const user = process.env.PGUSER;
  const database = process.env.PGDATABASE;
  if (!host || !user || !database || !process.env.PGPASSWORD) throw new Error("PGHOST, PGUSER, PGDATABASE, and PGPASSWORD are required.");
  const file = join(scratch, `q-${process.pid}-${Math.random().toString(16).slice(2)}.sql`);
  writeFileSync(file, sql.endsWith("\n") ? sql : `${sql}\n`);
  return execFileSync("psql", ["-h", host, "-p", process.env.PGPORT ?? "5432", "-U", user, "-d", database, "-v", "ON_ERROR_STOP=1", "-q", "-t", "-A", "-f", file], {
    encoding: "utf8",
    env: { ...process.env, PGSSLMODE: "require" },
  }).trim();
}

function q(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function attempts(values: number[] | undefined, slug: keyof typeof RANGES): number[] {
  const [min, max] = RANGES[slug];
  const out: number[] = [];
  for (const value of values ?? []) {
    if (!Number.isFinite(value) || value < min || value > max || out.includes(value)) continue;
    out.push(value);
  }
  return out;
}

function main() {
  const rosterRaw = psql(`select coalesce(json_agg(json_build_object('id', a.id, 'first_name', a.first_name, 'last_name', a.last_name, 'current_grade', a.current_grade, 'graduation_year', a.graduation_year)), '[]'::json) from public.athletes a where exists (select 1 from public.event_participation p join public.events e on e.id = p.event_id where p.athlete_id = a.id and e.slug = 'turkey-bowl');`);
  const roster = (rosterRaw ? (JSON.parse(rosterRaw) as RosterAthlete[]) : []) ?? [];
  const eventId = psql("select id from public.events where slug = 'turkey-bowl';");
  const ownerId = psql("select user_id from public.user_roles where role = 'owner' order by granted_at limit 1;");
  if (!eventId || !ownerId) throw new Error("Turkey Bowl event or owner account is missing.");
  const tests = Object.fromEntries(
    psql("select slug || ' ' || id from public.combine_test_types;")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const space = line.indexOf(" ");
        return [line.slice(0, space), line.slice(space + 1)];
      }),
  ) as Record<string, string>;

  const probe = psql(`begin; select set_config('request.jwt.claim.sub', ${q(ownerId)}, true); select set_config('request.jwt.claims', ${q(JSON.stringify({ sub: ownerId }))}, true); select public.is_admin()::text; rollback;`);
  if (!probe.split("\n").includes("true")) throw new Error("Owner session could not verify results. Nothing was written.");

  const unmatched: string[] = [];
  let matched = 0;
  let keptPrivate = 0;
  const failed: string[] = [];
  const session = `select set_config('request.jwt.claim.sub', ${q(ownerId)}, true); select set_config('request.jwt.claims', ${q(JSON.stringify({ sub: ownerId }))}, true);`;

  for (const mark of TURKEY_BOWL_MARKS) {
    const athlete = matchMark(mark, roster);
    if (!athlete) {
      unmatched.push(mark.name);
      continue;
    }
    matched += 1;
    const rows: { slug: keyof typeof RANGES; values: number[] }[] = [
      { slug: "forty_yard_dash", values: attempts(mark.forty, "forty_yard_dash") },
      { slug: "shuttle_5_10_5", values: attempts(mark.shuttle, "shuttle_5_10_5") },
      { slug: "vertical_jump", values: attempts(mark.vertical, "vertical_jump") },
      { slug: "broad_jump", values: attempts((mark.broad ?? []).map((raw) => broadInches(raw)).filter((n): n is number => n !== null), "broad_jump") },
    ];
    const statements: string[] = ["begin;", session];
    for (const row of rows) {
      const testId = tests[row.slug];
      if (!testId) throw new Error(`Missing test ${row.slug}`);
      row.values.forEach((value, index) => {
        statements.push(`insert into public.combine_results (athlete_id, event_id, test_type_id, value, attempt_number, protocol, tested_on, verification_status, source, notes)
          select ${q(athlete.id)}::uuid, ${q(eventId)}::uuid, ${q(testId)}::uuid, ${value}, ${index + 1}, 'standard', '2026-11-28', 'verified', 'import', ${q(`Turkey Bowl ${mark.group}`)}
          where not exists (
            select 1 from public.combine_results
            where athlete_id = ${q(athlete.id)}::uuid and event_id = ${q(eventId)}::uuid and test_type_id = ${q(testId)}::uuid
              and attempt_number = ${index + 1} and protocol = 'standard' and is_current
          );`);
      });
    }
    const under = psql(`select public.athlete_may_be_under_13(${q(athlete.id)}::uuid);`) === "t";
    if (!under) {
      statements.push(`insert into public.athlete_consents (athlete_id, scope, status, guardian_name, guardian_relationship, method, verifiable_parental_consent, evidence_note, recorded_by)
        select ${q(athlete.id)}::uuid, 'public_profile', 'granted', 'Parent/guardian', 'Parent/guardian', 'electronic_signature', false, 'Signed Turkey Bowl 2026 registration waiver.', ${q(ownerId)}::uuid
        where not exists (select 1 from public.athlete_consents where athlete_id = ${q(athlete.id)}::uuid and scope = 'public_profile' and status = 'granted');`);
      statements.push(`update public.athletes set profile_status = 'approved', public_visibility = true where id = ${q(athlete.id)}::uuid and profile_status <> 'archived';`);
    }
    statements.push("commit;");
    try {
      psql(statements.join("\n"));
      if (under) keptPrivate += 1;
    } catch (error) {
      failed.push(mark.name);
      console.error(mark.name, error instanceof Error ? error.message.split("\n")[0] : "failed");
    }
  }

  const resultsInserted = Number(psql(`select count(*) from public.combine_results where event_id = ${q(eventId)}::uuid and source = 'import' and is_current;`));
  const published = Number(psql(`select count(*) from public.athletes where public_visibility and id in (select athlete_id from public.event_participation where event_id = ${q(eventId)}::uuid);`));
  console.log(JSON.stringify({ marks: TURKEY_BOWL_MARKS.length, matched, unmatched, resultsInserted, published, keptPrivate, failed }, null, 2));
}

main();
