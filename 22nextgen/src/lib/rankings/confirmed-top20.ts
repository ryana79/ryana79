/**
 * Confirmed editorial rankings — exact public text.
 * Do not change spellings, order, groupings, or awards without an explicit update.
 */

export type ConfirmedRankingAthlete = {
  rank: number;
  /** Exact public name as confirmed. */
  name: string;
  /** Exact position string from the confirmed list (may include " / "). */
  position: string | null;
  /** Exact school/town string from the confirmed list (may be null). */
  school: string | null;
  /** DB match hints (display / legal / typo variants). First successful match wins. */
  match: string[];
};

export type ConfirmedRankingList = {
  slug: string;
  title: string;
  description: string;
  criteria: string;
  position?: string | null;
  entries: ConfirmedRankingAthlete[];
};

export type ConfirmedMvp = {
  label: string;
  category: "offensive_mvp" | "overall_mvp" | "defensive_mvp";
  name: string;
  match: string[];
};

export const OVERALL_TOP_20: ConfirmedRankingList = {
  slug: "overall-top-20",
  title: "Overall Top 20",
  description: "Confirmed Overall Top 20 editorial ranking from 22 NEXT GEN.",
  criteria:
    "Editorial overall ranking curated by 22 NEXT GEN staff from camp evaluation, film, and verified combine performance. Order and spellings are confirmed; a combine time alone is not treated as a full scouting evaluation.",
  entries: [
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
  ],
};

export const TOP_3_QBS: ConfirmedRankingList = {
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
};

export const TOP_3_OFFENSIVE_SKILLS: ConfirmedRankingList = {
  slug: "top-3-offensive-skills",
  title: "Top 3 Offensive Skills",
  description: "Confirmed Top 3 offensive skill players from the Overall Top 20 evaluation.",
  criteria: "Editorial Top 3 Offensive Skills ranking curated by 22 NEXT GEN staff. Names and order are confirmed.",
  entries: [
    { rank: 1, name: "Miles Block", position: "WR", school: "Marlboro", match: ["Miles Block"] },
    { rank: 2, name: "Chris “CJ” Castronova", position: "RB / ATH", school: "Manasquan", match: ["Chris Castronova", "Chris Castronuova", "CJ Castronova", "Castronuova"] },
    { rank: 3, name: "Johnsy Agosto", position: "WR", school: "Middletown", match: ["Johnsy Agosto"] },
  ],
};

export const TOP_3_DEFENSIVE_SKILLS: ConfirmedRankingList = {
  slug: "top-3-defensive-skills",
  title: "Top 3 Defensive Skills",
  description: "Confirmed Top 3 defensive skill players from the Overall Top 20 evaluation.",
  criteria: "Editorial Top 3 Defensive Skills ranking curated by 22 NEXT GEN staff. Names and order are confirmed.",
  entries: [
    { rank: 1, name: "Ben Reyes", position: "DB", school: "Old Bridge", match: ["Ben Reyes"] },
    { rank: 2, name: "Nicky Alba", position: "DB / WR", school: "Manalapan", match: ["Nicky Alba"] },
    { rank: 3, name: "Ahmad Shaw", position: "WR", school: "Sayreville", match: ["Ahmad Shaw", "AHMAD Shaw"] },
  ],
};

export const CONFIRMED_RANKING_LISTS: ConfirmedRankingList[] = [
  OVERALL_TOP_20,
  TOP_3_QBS,
  TOP_3_OFFENSIVE_SKILLS,
  TOP_3_DEFENSIVE_SKILLS,
];

export const CONFIRMED_MVPS: ConfirmedMvp[] = [
  { label: "Offensive MVP", category: "offensive_mvp", name: "Jai Graham", match: ["Jai Graham", "Jaiel Graham"] },
  { label: "Camp MVP", category: "overall_mvp", name: "Miles Block", match: ["Miles Block"] },
  { label: "Defensive MVP", category: "defensive_mvp", name: "Ben Reyes", match: ["Ben Reyes"] },
];

/** Subtitle line shown under the athlete name on ranking pages (exact confirmed text). */
export function rankingEntryNote(entry: ConfirmedRankingAthlete): string {
  return [entry.position, entry.school].filter(Boolean).join(" — ");
}

export type RankingBadge = {
  rankingSlug: string;
  rankingTitle: string;
  rank: number;
  /** Short label for card chrome, e.g. "#6 Overall". */
  label: string;
};

const BADGE_PRIORITY = ["overall-top-20", "top-3-qbs", "top-3-offensive-skills", "top-3-defensive-skills"] as const;

export function shortRankingBadgeLabel(rankingSlug: string, rankingTitle: string, rank: number): string {
  if (rankingSlug === "overall-top-20") return `#${rank} Overall`;
  if (rankingSlug === "top-3-qbs") return `#${rank} QB`;
  if (rankingSlug === "top-3-offensive-skills") return `#${rank} Offense`;
  if (rankingSlug === "top-3-defensive-skills") return `#${rank} Defense`;
  return `#${rank} ${rankingTitle}`;
}

/** Pick the single primary badge to pin on a player card (Overall preferred). */
export function primaryRankingBadge(badges: RankingBadge[]): RankingBadge | null {
  if (!badges.length) return null;
  const sorted = [...badges].sort((a, b) => {
    const pa = BADGE_PRIORITY.indexOf(a.rankingSlug as (typeof BADGE_PRIORITY)[number]);
    const pb = BADGE_PRIORITY.indexOf(b.rankingSlug as (typeof BADGE_PRIORITY)[number]);
    const ia = pa === -1 ? 99 : pa;
    const ib = pb === -1 ? 99 : pb;
    if (ia !== ib) return ia - ib;
    return a.rank - b.rank;
  });
  return sorted[0] ?? null;
}

export function normalizePersonKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[“”"']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}
