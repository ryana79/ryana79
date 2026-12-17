import { describe, expect, it } from "vitest";
import album from "@/lib/events/turkey-bowl-photos.json";
import { albumPhoto, eventPhotos, PAGE_SIZE } from "@/lib/events/turkey-bowl-gallery";

describe("Turkey Bowl photos", () => {
  it("includes each of the 485 Lightroom images once, with separate previews", () => {
    expect(album).toHaveLength(485);
    expect(new Set(album.map(row => row[0])).size).toBe(album.length);
    for (const row of album) {
      expect(row).toHaveLength(4);
      for (const id of row) expect(id).toMatch(/^[a-f0-9]{32}$/);
      const photo = albumPhoto(row, 0);
      expect(photo.full).not.toEqual(photo.preview);
      expect(new URL(photo.full).hostname).toBe("photos.adobe.io");
    }
    expect(album.slice(20 * PAGE_SIZE)).toHaveLength(5);
  });

  it("keeps existing gallery captions and URLs separate from the album", () => {
    const url = "https://example.com/field.jpg";
    expect(eventPhotos([{ path: url, alt: "On the field" }])).toEqual([{ full: url, preview: url, alt: "On the field" }]);
  });
});
