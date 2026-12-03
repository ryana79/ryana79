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
      { id: "5", first_name: "Andre", last_name: "Jackson", current_grade: 8, graduation_year: 2031 },
      { id: "6", first_name: "Andretti", last_name: "Jackson", current_grade: 6, graduation_year: 2033 },
      { id: "7", first_name: "David", last_name: "Castro II", current_grade: 8, graduation_year: 2031 },
      { id: "8", first_name: "John", last_name: "O'Brien-Skubienski", current_grade: 7, graduation_year: 2032 },
      { id: "9", first_name: "Michael", last_name: "O'Brien-Skubienski", current_grade: 7, graduation_year: 2032 },
      { id: "10", first_name: "JOHN \"JACK\"", last_name: "SHEA", current_grade: 3, graduation_year: 2036 },
    ];
    expect(matchMark({ name: "Mikey Russo", group: "Younger A" }, roster)?.id).toBe("1");
    expect(matchMark({ name: "Jayden Smith", group: "B3" }, roster)?.id).toBe("3");
    expect(matchMark({ name: "Someone Smith", group: "B3" }, roster)).toBeNull();
    expect(matchMark({ name: "Andre Jackson", group: "A3" }, roster)?.id).toBe("5");
    expect(matchMark({ name: "David Castro", group: "B3" }, roster)?.id).toBe("7");
    expect(matchMark({ name: "John O'Brien", aliases: ["John O'Brien-Skubienski"], group: "B3" }, roster)?.id).toBe("8");
    expect(matchMark({ name: "Jack Shea", aliases: ["John Jack Shea"], group: "Younger B" }, roster)?.id).toBe("10");
  });
});
