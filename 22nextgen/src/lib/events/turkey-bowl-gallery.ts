import { mediaUrl } from "@/lib/media";
import type { EventRow } from "@/lib/types";

export const ALBUM_URL = "https://adobe.ly/3XKyfSI";
export const PAGE_SIZE = 24;

// Public Lightroom share. Each manifest row holds the asset, revision and two rendition IDs.
// Use Adobe's published preview URLs so no originals or EXIF data are copied into the repo.
const space = "https://photos.adobe.io/v2/spaces/4ace423a51f448538702f2661b71f1c1";

export function albumPhoto([asset, revision, small, large]: string[], index: number) {
  const url = (id: string) => `${space}/assets/${asset}/revisions/${revision}/renditions/${id}?api_key=LightroomMobileWeb1`;
  return { preview: url(small), full: url(large), alt: `Turkey Bowl photo ${index + 1} by Alex Levit` };
}

export function eventPhotos(items: EventRow["gallery"]) {
  return items.flatMap(({ path, alt }) => {
    const url = mediaUrl(path);
    return url ? [{ preview: url, full: url, alt: alt || "Turkey Bowl highlight" }] : [];
  });
}
