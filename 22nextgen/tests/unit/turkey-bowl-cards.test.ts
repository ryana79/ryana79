import { describe, expect, it } from "vitest";
import { parsePositions, parseTurkeyBowlCard, submissionIdFromUrl } from "@/lib/events/turkey-bowl-cards";

describe("Turkey Bowl player card parser", () => {
  it("reads a labeled write-up and keeps the submission id separate from the form id", () => {
    const card = parseTurkeyBowlCard({
      submittedOn: "Nov 7, 2026",
      athleteName: "Jordan Example",
      cardText: "Shirt size: Youth Large\nAge-Grade: 14, 8th\nHeight: 5'4\", 105 pounds\nTown: Holmdel\nTeam: Holmdel Hornets\nPosition: WR/QB",
      guardianEmail: "parent@example.com",
      address: "10 Example Place Holmdel, New Jersey, 07733",
      signatureUrl: "https://www.jotform.com/uploads/colinpbo22/262968164718067/6716849937014289101/6716849937014289101_signature_9.png",
      photoUrl: "https://www.jotform.com/uploads/colinpbo22/262968164718067/6716849937014289101/photo.jpeg?nc=1",
      paymentText: "Total: $60.00\nTransaction ID: pi_example",
    });
    expect(card?.submissionId).toBe("6716849937014289101");
    expect(card?.shirtSize).toBe("Youth L");
    expect(card?.grade).toBe(8);
    expect(card?.heightIn).toBe(64);
    expect(card?.weightLb).toBe(105);
    expect(card?.town).toBe("Holmdel");
    expect(card?.team).toBe("Holmdel Hornets");
    expect(card?.primaryPosition).toBe("WR");
    expect(card?.secondaryPosition).toBe("QB");
    expect(card?.graduationYear).toBe(2031);
    expect(card?.photoUrl).toBe("https://www.jotform.com/uploads/colinpbo22/262968164718067/6716849937014289101/photo.jpeg");
    expect(card?.state).toBe("NJ");
  });

  it("reads slash-separated measurements and a short position code", () => {
    const card = parseTurkeyBowlCard({
      athleteName: "Casey Example",
      cardText: "Men's sm / 14 / 9th / 5'8\" / 125 / Manalapan / Manalapan Braves / we-s",
      address: "118 Example Blvd Manalapan, NJ, 07726",
      guardianEmail: "parent@example.com",
    });
    expect(card?.shirtSize).toBe("Adult S");
    expect(card?.grade).toBe(9);
    expect(card?.heightIn).toBe(68);
    expect(card?.weightLb).toBe(125);
    expect(card?.team).toBe("Manalapan Braves");
    expect(card?.primaryPosition).toBe("WR");
    expect(card?.secondaryPosition).toBe("S");
    expect(parsePositions("OT / DT")).toEqual(["OL", "DL"]);
  });

  it("skips a row with no athlete name", () => {
    expect(parseTurkeyBowlCard({ athleteName: "", cardText: "Youth L" })).toBeNull();
    expect(submissionIdFromUrl("https://www.jotform.com/uploads/colinpbo22/262968164718067/")).toBeNull();
  });
});
