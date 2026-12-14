#!/usr/bin/env node
/**
 * Apply confirmed Overall Top 20 + category rankings + MVP awards to the database.
 *
 * Usage:
 *   DATABASE_URL=postgres://... node scripts/apply-confirmed-rankings.mjs
 *   DRY_RUN=1 DATABASE_URL=... node scripts/apply-confirmed-rankings.mjs
 *
 * Matches athletes by fuzzy name aliases from src/lib/rankings/confirmed-top20.ts
 * (duplicated here so the script runs without a TS build step).
 */
import pg from "pg";

const DRY = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";

const OVERALL = [
  { rank: 1, name: "Miles Block", position: "WR", school: "Marlboro", match: ["Miles Block"] },
  { rank: 2, name: "Chris “CJ” Castronova", position: "RB / ATH", school: "Manasquan", match: ["Chris Castronova", "Chris Castronuova", "CJ Castronova", "Castronuova"] },
  { rank: 3, name: "Rafael Marquez", position: "RB / S", school: "East Brunswick", match: ["Rafael Marquez"] },
  { rank: 4, name: "Ben Reyes", position: "DB", school: "Old Bridge", match: ["Ben Reyes"] },
  { rank: 5, name: "Johnsy Agosto", position: "WR", school: "Middletown", match: ["Johnsy Agosto"] },
  { rank: 6, name: "Tyler Ellis", position: "RB / S", school: "Matawan", match: ["Tyler Ellis"] },
  { rank: 7, name: "Jake Flynn", position: "RB / LB", school: "Old Bridge", match: ["Jake Flynn"] },
  { rank: 8, name: "Jai Graham", position: "QB", school: null, match: ["Jai Graham", "Jaiel Graham"] },
  { rank: 9, name: "Trevor Chong", position: "QB", school: "Manalapan", match: ["Trevor Chong"] },
  { rank: 10, name: "Lucas Toro", position: "WR", school: "Bridgewater", match: ["Lucas Toro"] },
  { rank: 11, name: "Nicky Alba", position: "DB / WR", school: "Manalapan", match: ["Nicky Alba"] },
  { rank: 12, name: "Mike Mercado", position: "QB", school: "Marlboro", match: ["Mike Mercado"] },
  { rank: 13, name: "Lucas Giocoli", position: "RB", school: "Manalapan", match: ["Lucas Giocoli"] },
  { rank: 14, name: "Ethan Arrighetta", position: "RB", school: "Hazlet", match: ["Ethan Arrighetta"] },
  { rank: 15, name: "Matthew Vega", position: "WR / CB", school: "Manalapan", match: ["Matthew Vega"] },
  { rank: 16, name: "Luke Papcun", position: "QB", school: null, match: ["Luke Papcun", "Jeff Papcun"] },
  { rank: 17, name: "Lorenzo Gambale", position: "LB / DB", school: "Manalapan", match: ["Lorenzo Gambale", "orenzoL Gambale", "Orenzo Gambale"] },
  { rank: 18, name: "Barry Dunson", position: "WR", school: "Carteret", match: ["Barry Dunson"] },
  { rank: 19, name: "Ahmad Shaw", position: "WR", school: "Sayreville", match: ["Ahmad Shaw", "AHMAD Shaw"] },
  { rank: 20, name: "Frankie Ruiz", position: "WR / LB", school: "Pequannock", match: ["Frankie Ruiz"] },
];

const LISTS = [
  {
    slug: "overall-top-20",
    title: "Overall Top 20",
    description: "Confirmed Overall Top 20 editorial ranking from 22 NEXT GEN.",
    criteria:
      "Editorial overall ranking curated by 22 NEXT GEN staff from camp evaluation, film, and verified combine performance. Order and spellings are confirmed; a combine time alone is not treated as a full scouting evaluation.",
    position: null,
    entries: OVERALL,
  },
  {
    slug: "top-3-qbs",
    title: "Top 3 QBs",
    description: "Confirmed Top 3 quarterbacks from the Overall Top 20 evaluation.",
    criteria: "Editorial Top 3 QB ranking curated by 22 NEXT GEN staff. Names and order are confirmed.",
    position: "QB",
    entries: [
      { rank: 1, name: "Jai Graham", position: "QB", school: null, match: ["Jai Graham", "Jaiel Graham"] },
      { rank: 2, name: "Trevor Chong", position: "QB", school: "Manalapan", match: ["Trevor Chong"] },
      { rank: 3, name: "Mike Mercado", position: "QB", school: "Marlboro", match: ["Mike Mercado"] },
    ],
  },
  {
    slug: "top-3-offensive-skills",
    title: "Top 3 Offensive Skills",
    description: "Confirmed Top 3 offensive skill players from the Overall Top 20 evaluation.",
    criteria: "Editorial Top 3 Offensive Skills ranking curated by 22 NEXT GEN staff. Names and order are confirmed.",
    position: null,
    entries: [
      { rank: 1, name: "Miles Block", position: "WR", school: "Marlboro", match: ["Miles Block"] },
      { rank: 2, name: "Chris “CJ” Castronova", position: "RB / ATH", school: "Manasquan", match: ["Chris Castronova", "Chris Castronuova", "CJ Castronova", "Castronuova"] },
      { rank: 3, name: "Johnsy Agosto", position: "WR", school: "Middletown", match: ["Johnsy Agosto"] },
    ],
  },
  {
    slug: "top-3-defensive-skills",
    title: "Top 3 Defensive Skills",
    description: "Confirmed Top 3 defensive skill players from the Overall Top 20 evaluation.",
    criteria: "Editorial Top 3 Defensive Skills ranking curated by 22 NEXT GEN staff. Names and order are confirmed.",
    position: null,
    entries: [
      { rank: 1, name: "Ben Reyes", position: "DB", school: "Old Bridge", match: ["Ben Reyes"] },
      { rank: 2, name: "Nicky Alba", position: "DB / WR", school: "Manalapan", match: ["Nicky Alba"] },
      { rank: 3, name: "Ahmad Shaw", position: "WR", school: "Sayreville", match: ["Ahmad Shaw", "AHMAD Shaw"] },
    ],
  },
];

const MVPS = [
  { label: "Offensive MVP", category: "offensive_mvp", name: "Jai Graham", match: ["Jai Graham", "Jaiel Graham"] },
  { label: "Camp MVP", category: "overall_mvp", name: "Miles Block", match: ["Miles Block"] },
  { label: "Defensive MVP", category: "defensive_mvp", name: "Ben Reyes", match: ["Ben Reyes"] },
];

function normalize(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[“”"']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function noteFor(entry) {
  return [entry.position, entry.school].filter(Boolean).join(" — ");
}

function matchAthlete(athletes, entry) {
  const hints = entry.match.map(normalize);
  const scored = [];
  for (const a of athletes) {
    const full = normalize(`${a.first_name} ${a.last_name}`);
    const display = normalize(a.display_name || "");
    const last = normalize(a.last_name || "");
    for (const hint of hints) {
      if (full === hint || display === hint) {
        scored.push({ a, score: 100 });
        break;
      }
      if (hint.includes(" ") && (full.includes(hint) || hint.includes(full))) {
        scored.push({ a, score: 90 });
        break;
      }
      const hintLast = hint.split(" ").at(-1);
      const hintFirst = hint.split(" ")[0];
      if (hintLast && last === hintLast && (full.includes(hintFirst) || normalize(a.first_name).includes(hintFirst) || hintFirst.includes(normalize(a.first_name)))) {
        scored.push({ a, score: 80 });
        break;
      }
      if (hintLast && last === hintLast && hints.some((h) => h === last || h.endsWith(` ${last}`))) {
        // last-name-only hints like Castronuova
        if (!hint.includes(" ") || hint.split(" ").length === 1) {
          scored.push({ a, score: 70 });
          break;
        }
      }
    }
  }
  scored.sort((x, y) => y.score - x.score);
  if (!scored.length) return null;
  if (scored.length > 1 && scored[0].score === scored[1].score) {
    throw new Error(`Ambiguous match for ${entry.name}: ${scored.map((s) => `${s.a.first_name} ${s.a.last_name}`).join(", ")}`);
  }
  return scored[0].a;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    const { rows: athletes } = await client.query(
      `select id, slug, first_name, last_name, display_name, awards
       from public.athletes
       where profile_status = 'approved' and public_visibility = true`,
    );

    const resolvedLists = [];
    for (const list of LISTS) {
      const entries = list.entries.map((e) => {
        const athlete = matchAthlete(athletes, e);
        if (!athlete) throw new Error(`No athlete match for ${list.slug} #${e.rank} ${e.name}`);
        return { ...e, athlete };
      });
      resolvedLists.push({ ...list, entries });
      console.log(`\n${list.title}`);
      for (const e of entries) {
        console.log(`  #${e.rank} ${e.name} → ${e.athlete.slug} (${e.athlete.first_name} ${e.athlete.last_name})`);
      }
    }

    const resolvedMvps = MVPS.map((m) => {
      const athlete = matchAthlete(athletes, m);
      if (!athlete) throw new Error(`No athlete match for MVP ${m.label} ${m.name}`);
      return { ...m, athlete };
    });
    console.log("\nMVPs");
    for (const m of resolvedMvps) console.log(`  ${m.label} → ${m.athlete.slug}`);

    // Display-name corrections for confirmed public spellings
    const displayFixes = new Map();
    for (const list of resolvedLists) {
      for (const e of list.entries) displayFixes.set(e.athlete.id, e.name);
    }
    // Prefer Overall Top 20 names
    for (const e of resolvedLists.find((l) => l.slug === "overall-top-20").entries) {
      displayFixes.set(e.athlete.id, e.name);
    }

    if (DRY) {
      console.log("\nDRY_RUN=1 — no writes.");
      return;
    }

    await client.query("begin");
    const now = new Date().toISOString();
    const owner = (await client.query(`select id from auth.users where email = 'ryanmohammadamir@gmail.com' limit 1`)).rows[0]?.id ?? null;

    for (const [athleteId, displayName] of displayFixes) {
      await client.query(`update public.athletes set display_name = $2, updated_at = now() where id = $1`, [athleteId, displayName]);
    }
    // Fix known first_name typo for Lorenzo
    const lorenzo = resolvedLists[0].entries.find((e) => e.rank === 17)?.athlete;
    if (lorenzo) {
      await client.query(`update public.athletes set first_name = 'Lorenzo', display_name = $2, updated_at = now() where id = $1`, [
        lorenzo.id,
        displayFixes.get(lorenzo.id) || "Lorenzo Gambale",
      ]);
    }

    for (const list of resolvedLists) {
      const existing = await client.query(`select id from public.rankings where slug = $1`, [list.slug]);
      let rankingId = existing.rows[0]?.id;
      if (rankingId) {
        await client.query(
          `update public.rankings
           set title = $2, description = $3, criteria = $4, position = $5,
               status = 'published', published_at = coalesce(published_at, $6::timestamptz),
               approved_at = coalesce(approved_at, $6::timestamptz), approved_by = coalesce(approved_by, $7),
               updated_at = now()
           where id = $1`,
          [rankingId, list.title, list.description, list.criteria, list.position, now, owner],
        );
        await client.query(`delete from public.ranking_entries where ranking_id = $1`, [rankingId]);
      } else {
        const inserted = await client.query(
          `insert into public.rankings
             (slug, title, description, criteria, position, status, published_at, approved_at, approved_by)
           values ($1,$2,$3,$4,$5,'published',$6::timestamptz,$6::timestamptz,$7)
           returning id`,
          [list.slug, list.title, list.description, list.criteria, list.position, now, owner],
        );
        rankingId = inserted.rows[0].id;
      }
      for (const e of list.entries) {
        await client.query(
          `insert into public.ranking_entries (ranking_id, athlete_id, rank, note)
           values ($1,$2,$3,$4)`,
          [rankingId, e.athlete.id, e.rank, noteFor(e) || null],
        );
      }
    }

    for (const m of resolvedMvps) {
      const existingAward = await client.query(
        `select id from public.athlete_awards
         where athlete_id = $1 and award_category = $2 and lower(btrim(award_label)) = lower(btrim($3))
         limit 1`,
        [m.athlete.id, m.category, m.label],
      );
      if (!existingAward.rows.length) {
        await client.query(
          `insert into public.athlete_awards (athlete_id, award_category, award_label, source, notes)
           values ($1,$2,$3,'manual',$4)`,
          [m.athlete.id, m.category, m.label, "confirmed rankings 2026-12-14"],
        );
      }
      // Public awards text array on athlete profile
      const current = Array.isArray(m.athlete.awards) ? m.athlete.awards : [];
      if (!current.includes(m.label)) {
        const next = [...current, m.label];
        await client.query(`update public.athletes set awards = $2::text[], updated_at = now() where id = $1`, [m.athlete.id, next]);
        m.athlete.awards = next;
      }
    }

    await client.query("commit");
    console.log("\nApplied confirmed rankings + MVP awards.");
  } catch (e) {
    try {
      await client.query("rollback");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
