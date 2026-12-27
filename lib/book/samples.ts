import type { Photo } from "@/lib/types";
import { SAMPLES, samplePhoto, type SampleId } from "@/lib/print/defaults";
import { pictureRect } from "@/lib/scrapbook/picture";
import { formatById } from "@/lib/print/formats";
import { isSlot, type Doc } from "@/lib/scrapbook/types";

const ORDER: SampleId[] = ["window", "cat", "lighthouse", "coffee", "sails", "cottage", "island", "door", "headland", "street", "barn", "parrots", "boat", "river", "plane", "pier", "hats"];

/** Fills a page's frames with bundled photos, for previews only. */
export function withSamples(doc: Doc, start = 0): { doc: Doc; find: (id: string | null) => Photo | undefined } {
  const photos = new Map<string, Photo>();
  let queue: SampleId[] = [];
  const els = doc.els.map((e, i) => {
    if (!isSlot(e)) return e;
    if (!queue.length) queue = ORDER.map((_, n) => ORDER[(n + start * 5) % ORDER.length]);
    let want: number;
    if (e.type === "picture") { const r = pictureRect(e.frame, e.w, e.h); want = r.w / r.h; } else { const [w, h] = formatById(e.format ?? "mini").photo; want = w / h; }
    const miss = (id: SampleId) => Math.abs(Math.log(SAMPLES[id].w / SAMPLES[id].h / want));
    const pick = queue.slice(0, 5).reduce((a, b) => (miss(b) < miss(a) - 0.55 ? b : a));
    queue = queue.filter((q) => q !== pick);
    const key = `${pick}#${i}`;
    photos.set(key, { ...samplePhoto(pick), id: `sample-${pick}` });
    return { ...e, photoId: key };
  });
  return { doc: { ...doc, els } as Doc, find: (id) => (id ? photos.get(id) : undefined) };
}
