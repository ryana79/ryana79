import { describe, expect, it } from "vitest";
import { todayInNJ } from "@/lib/format";
import {
  NJ_LOVES_BALL_COPY,
  NJ_LOVES_BALL_DIVISIONS,
  NJ_LOVES_BALL_EVENT,
  NJ_LOVES_BALL_FAQS,
  NJ_LOVES_BALL_SLUG,
  asPublicNjLovesBall,
  mergeNjLovesBall,
} from "@/lib/events/nj-loves-ball";
import type { EventRow } from "@/lib/types";

describe("NJ Loves Ball public event", () => {
  it("uses confirmed venue and pricing without a Jotform", () => {
    const event = asPublicNjLovesBall({
      ...NJ_LOVES_BALL_EVENT,
      venue_name: "Secret Stadium",
      city: "Somewhere",
      price_cents: 10000,
      price_note: "$100",
      registration_status: "open",
      jotform_url: "https://form.jotform.com/250123456789012",
      jotform_form_id: "250123456789012",
    });
    expect(event.slug).toBe(NJ_LOVES_BALL_SLUG);
    expect(event.venue_name).toBe("Daniel P. Ryan Field");
    expect(event.city).toBe("Monroe Township");
    expect(event.price_cents).toBe(6500);
    expect(event.price_note).toContain("$79");
    expect(event.jotform_url).toBeNull();
    expect(event.jotform_form_id).toBeNull();
    expect(event.registration_status).toBe("coming_soon");
    expect(NJ_LOVES_BALL_COPY.lead).toBe("750 ATHLETES. FIVE DIVISIONS. ONE STAGE.");
    expect(NJ_LOVES_BALL_DIVISIONS).toHaveLength(5);
    expect(NJ_LOVES_BALL_DIVISIONS.reduce((sum, d) => sum + d.capacity, 0)).toBe(750);
    expect(NJ_LOVES_BALL_FAQS.length).toBeGreaterThan(3);
  });

  it("merges into upcoming showcase lists and moves to past after the event date", () => {
    const before = todayInNJ(new Date("2027-02-15T04:59:59Z"));
    const after = todayInNJ(new Date("2027-02-16T05:00:00Z"));
    expect(mergeNjLovesBall([], { today: before }).map((e) => e.slug)).toEqual([NJ_LOVES_BALL_SLUG]);
    expect(mergeNjLovesBall([], { today: before, type: "showcase" })).toHaveLength(1);
    expect(mergeNjLovesBall([], { today: before, type: "combine" })).toHaveLength(0);
    expect(mergeNjLovesBall([], { today: before, region: "Central Jersey" })).toHaveLength(1);
    expect(mergeNjLovesBall([], { today: after })).toEqual([]);
    expect(mergeNjLovesBall([], { past: true, today: after })).toHaveLength(1);

    const stored = { ...NJ_LOVES_BALL_EVENT, id: "stored", hero_image_path: "events/nlb/hero.jpg" };
    const other: EventRow = { ...stored, id: "other", slug: "other-event", event_date: "2027-03-01" };
    const events = mergeNjLovesBall([other, stored], { today: before });
    expect(events.map((e) => e.id)).toEqual(["stored", "other"]);
    expect(events[0].hero_image_path).toBe("events/nlb/hero.jpg");
  });
});
