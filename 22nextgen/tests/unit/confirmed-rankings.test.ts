import { describe, expect, it } from "vitest";
import {
  CONFIRMED_MVPS,
  CONFIRMED_RANKING_LISTS,
  OVERALL_TOP_20,
  normalizePersonKey,
  primaryRankingBadge,
  rankingEntryNote,
  shortRankingBadgeLabel,
} from "@/lib/rankings/confirmed-top20";

describe("confirmed Top 20 content", () => {
  it("keeps Overall Top 20 exact order and size", () => {
    expect(OVERALL_TOP_20.entries).toHaveLength(20);
    expect(OVERALL_TOP_20.entries.map((e) => e.rank)).toEqual([...Array(20)].map((_, i) => i + 1));
    expect(OVERALL_TOP_20.entries[0]?.name).toBe("Miles Block");
    expect(OVERALL_TOP_20.entries[1]?.name).toBe("Chris “CJ” Castronova");
    expect(OVERALL_TOP_20.entries[7]?.name).toBe("Jai Graham");
    expect(OVERALL_TOP_20.entries[16]?.name).toBe("Lorenzo Gambale");
    expect(OVERALL_TOP_20.entries[19]?.name).toBe("Frankie Ruiz");
  });

  it("publishes the four confirmed lists and three MVP awards", () => {
    expect(CONFIRMED_RANKING_LISTS.map((l) => l.slug)).toEqual([
      "overall-top-20",
      "top-3-qbs",
      "top-3-offensive-skills",
      "top-3-defensive-skills",
    ]);
    expect(CONFIRMED_MVPS.map((m) => m.label)).toEqual(["Offensive MVP", "Camp MVP", "Defensive MVP"]);
  });

  it("formats ranking notes and card badge labels", () => {
    expect(rankingEntryNote(OVERALL_TOP_20.entries[0]!)).toBe("WR — Marlboro");
    expect(rankingEntryNote(OVERALL_TOP_20.entries[7]!)).toBe("QB");
    expect(shortRankingBadgeLabel("overall-top-20", "Overall Top 20", 6)).toBe("#6 Overall");
    expect(
      primaryRankingBadge([
        { rankingSlug: "top-3-qbs", rankingTitle: "Top 3 QBs", rank: 1, label: "#1 QB" },
        { rankingSlug: "overall-top-20", rankingTitle: "Overall Top 20", rank: 8, label: "#8 Overall" },
      ])?.label,
    ).toBe("#8 Overall");
  });

  it("normalizes CJ / Jaiel / quote variants for matching", () => {
    expect(normalizePersonKey('Chris “CJ” Castronova')).toBe("chris cj castronova");
    expect(normalizePersonKey("Jaiel Graham")).toBe("jaiel graham");
    expect(normalizePersonKey("orenzoL Gambale")).toBe("orenzol gambale");
  });
});
