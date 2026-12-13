import { todayInNJ } from "@/lib/format";
import { describe, expect, it } from "vitest";
import { LOMBARDI_DIRECTIONS_URL, TURKEY_BOWL_EVENT, asPublicTurkeyBowl, directionsFor, mergeTurkeyBowl } from "@/lib/events/turkey-bowl";
import type { EventRow } from "@/lib/types";

describe("Turkey Bowl public event", () => {
  it("stays closed and points directions at the Lombardi Field pin", () => {
    const event = asPublicTurkeyBowl({ ...TURKEY_BOWL_EVENT, registration_status: "open", jotform_url: "https://form.jotform.com/250123456789012" });
    expect(event.registration_status).toBe("closed");
    expect(event.jotform_url).toBeNull();
    expect(event.jotform_form_id).toBeNull();
    expect(directionsFor(event)).toBe(LOMBARDI_DIRECTIONS_URL);
    expect(directionsFor(event)).toContain("query_place_id=ChIJGR0zOdHNw4kR34MkxjntzTI");
  });

  it("keeps uploaded hero, card, and gallery media from the stored row", () => {
    const event = asPublicTurkeyBowl({
      ...TURKEY_BOWL_EVENT,
      hero_image_path: "events/turkey-bowl/hero/demo.jpg",
      card_image_path: "events/turkey-bowl/card/demo.jpg",
      gallery: [{ path: "events/turkey-bowl/gallery/demo.jpg", alt: "Turkey Bowl" }],
    });
    expect(event.hero_image_path).toBe("events/turkey-bowl/hero/demo.jpg");
    expect(event.card_image_path).toBe("events/turkey-bowl/card/demo.jpg");
    expect(event.gallery).toEqual([{ path: "events/turkey-bowl/gallery/demo.jpg", alt: "Turkey Bowl" }]);
  });

  it("moves to past events at New Jersey midnight and preserves the stored record", () => {
    const before = todayInNJ(new Date("2026-11-29T04:59:59Z"));
    const today = todayInNJ(new Date("2026-11-29T05:00:00Z"));
    expect(mergeTurkeyBowl([], { today: before })).toHaveLength(1);
    expect(mergeTurkeyBowl([TURKEY_BOWL_EVENT], { today })).toEqual([]);
    const past = { past: true, today };
    expect(mergeTurkeyBowl([], { ...past, type: "combine" })).toHaveLength(1);
    expect(mergeTurkeyBowl([], { ...past, type: "showcase" })).toHaveLength(0);
    expect(mergeTurkeyBowl([], { ...past, region: "North Jersey" })).toHaveLength(0);
    const stored = { ...TURKEY_BOWL_EVENT, id: "stored", hero_image_path: "photo.jpg" };
    const older: EventRow = { ...stored, id: "other", slug: "older", event_date: "2026-10-02" };
    const events = mergeTurkeyBowl([older, stored], past);
    expect(events.map(event => event.id)).toEqual(["stored", "other"]);
    expect(events[0].hero_image_path).toBe("photo.jpg");
  });
});
