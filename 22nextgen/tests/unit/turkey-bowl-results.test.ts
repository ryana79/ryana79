import { describe, expect, it } from "vitest";
import { TURKEY_BOWL_MARKS, broadInches, matchMark } from "@/lib/events/turkey-bowl-results";

describe("Turkey Bowl combine marks", () => {
  it("does not include Troy or Trey Schuman", () => {
    expect(TURKEY_BOWL_MARKS.some((mark) => /schuman/i.test(`${mark.name} ${(mark.aliases ?? []).join(" ")}`))).toBe(false);
  });

  it("converts broad-jump feet into inches", () => {
    expect(broadInches("7'2")).toBe(86);
    expect(broadInches("7'10")).toBe(94);
    expect(broadInches("5")).toBe(60);
    expect(broadInches("3'2")).toBe(38);
  });

  it("matches a nickname to one roster athlete and skips an ambiguous last name", () => {
    const roster = [
      { id: "1", first_name: "Michael", last_name: "Russo", current_grade: 4, graduation_year: 2035 },
      { id: "2", first_name: "Nicholas", last_name: "Tirado", current_grade: 4, graduation_year: 2035 },
      { id: "3", first_name: "Jayden", last_name: "Smith", current_grade: 8, graduation_year: 2031 },
      { id: "4", first_name: "Jordan", last_name: "Smith", current_grade: 9, graduation_year: 2030 },
    ];
    expect(matchMark({ name: "Mikey Russo", group: "Younger A" }, roster)?.id).toBe("1");
    expect(matchMark({ name: "Jayden Smith", group: "B3" }, roster)?.id).toBe("3");
    expect(matchMark({ name: "Someone Smith", group: "B3" }, roster)).toBeNull();
  });
});
