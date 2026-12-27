import type { Photo } from "@/lib/types";
import { develop } from "@/lib/film/client";
import { getOriginal, getPreview, getSmall, type Quality } from "@/lib/print/source";
import { ctx2d, makeCanvas } from "@/lib/utils";
import type { Source } from "./picture";
import type { PictureEl, PictureLook } from "./types";

/** Soft black and white: slightly lifted blacks and a trace of warmth. */
function mono(img: ImageData) {
  const d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const l = (d[p] * 0.32 + d[p + 1] * 0.56 + d[p + 2] * 0.12) / 255;
    const v = (0.045 + 0.94 * (l * 0.65 + l * l * (3 - 2 * l) * 0.35)) * 255;
    d[p] = v * 1.012;
    d[p + 1] = v;
    d[p + 2] = v * 0.975;
  }
  return img;
}

async function finish(src: CanvasImageSource, w: number, h: number, photo: Photo, look: PictureLook) {
  const c = makeCanvas(w, h);
  const x = ctx2d(c, true);
  x.imageSmoothingQuality = "high";
  x.drawImage(src, 0, 0, c.width, c.height);
  const img = x.getImageData(0, 0, c.width, c.height);
  x.putImageData(look === "mono" ? mono(img) : await develop(img, photo.settings), 0, 0);
  return c;
}

const cache = new Map<string, Promise<HTMLCanvasElement>>();

/** The whole photo in the chosen look, ready to be cropped into a frame. */
export function pictureSource(photo: Photo, look: PictureLook, quality: "small" | "preview"): Promise<HTMLCanvasElement> {
  const load = quality === "small" ? getSmall : getPreview;
  if (look === "natural") return load(photo);
  const { preset, adjust } = photo.settings;
  const key = `${photo.id}.${photo.rev ?? 0}|${quality}|${look}|${look === "film" ? preset + Object.values(adjust).join() : ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const job = load(photo).then((c) => finish(c, c.width, c.height, photo, look));
  job.catch(() => cache.delete(key));
  cache.set(key, job);
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  return job;
}

/** A picture for final output, no larger than the page can show. */
export async function exportSource(photo: Photo, el: PictureEl, pxPerUnit: number, quality: Quality): Promise<Source & { close: () => void }> {
  if (quality !== "full") {
    const c = await pictureSource(photo, el.look, quality);
    return { image: c, width: c.width, height: c.height, close: () => {} };
  }
  const d = await getOriginal(photo);
  const fill = (Math.max(el.w / d.width, el.h / d.height, el.w / d.height, el.h / d.width) * Math.max(1, el.crop.zoom)) * pxPerUnit;
  // Three-megapixel headroom under the iPhone canvas limit.
  const s = Math.min(1, fill * 1.15, Math.sqrt(13_000_000 / (d.width * d.height)));
  if (el.look === "natural" && s > 0.5) return d;
  const w = Math.round(d.width * s), h = Math.round(d.height * s);
  let c: HTMLCanvasElement;
  if (el.look === "natural") {
    c = makeCanvas(w, h);
    const x = ctx2d(c);
    x.imageSmoothingQuality = "high";
    x.drawImage(d.image, 0, 0, w, h);
  } else c = await finish(d.image, w, h, photo, el.look);
  d.close();
  return { image: c, width: w, height: h, close: () => { c.width = 0; c.height = 0; } };
}
