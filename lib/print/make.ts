import type { Photo } from "@/lib/types";
import { develop } from "@/lib/film/client";
import { ctx2d, freeCanvas, makeCanvas } from "@/lib/utils";
import { drawCropped } from "./crop";
import { loadFont } from "./fonts";
import { printLayout } from "./formats";
import { drawPrint, drawShadow, SHADOW_PAD } from "./render";
import { getOriginal, getPreview, getSmall, type Quality } from "./source";

interface Options {
  /** Long edge of the card itself, in pixels. */
  edge: number;
  shadow?: boolean;
  /** "full" goes back to the uploaded file instead of an on-screen copy. */
  quality?: Quality;
}

/** Crop, develop, frame and caption one photo. Used by thumbnails, scrapbooks and exports alike. */
export async function makePrint(photo: Photo, { edge, shadow = false, quality = "preview" }: Options) {
  const s = photo.settings;
  const l = printLayout(s.format, s.frame);
  const k = edge / Math.max(l.w, l.h);

  const pic = makeCanvas(l.pw * k, l.ph * k);
  const pctx = ctx2d(pic, true);
  if (quality === "full") {
    const d = await getOriginal(photo);
    drawCropped(pctx, d.image, d.width, d.height, s.crop, pic.width, pic.height);
    d.close();
  } else {
    const src = await (quality === "small" ? getSmall : getPreview)(photo);
    drawCropped(pctx, src, src.width, src.height, s.crop, pic.width, pic.height);
  }
  const done = await develop(pctx.getImageData(0, 0, pic.width, pic.height), s);
  pctx.putImageData(done, 0, 0);

  if (s.caption.text || s.caption.dateOn) await loadFont(s.caption.font);
  const pad = shadow ? SHADOW_PAD : 0;
  const out = makeCanvas((l.w + pad * 2) * k, (l.h + pad * 2) * k);
  const ctx = ctx2d(out);
  ctx.scale(out.width / (l.w + pad * 2), out.height / (l.h + pad * 2));
  ctx.translate(pad, pad);
  if (shadow) drawShadow(ctx, l, s.frame.radius, s.frame.shadow, k);
  drawPrint(ctx, pic, s);
  freeCanvas(pic);
  return { canvas: out, pxPerMm: k };
}

/** Recently made prints, keyed by everything that affects how they look. */
const cache = new Map<string, Promise<HTMLCanvasElement>>();
export function cachedPrint(photo: Photo, edge: number, shadow = false) {
  const key = `${photo.id}.${photo.rev ?? 0}|${edge}|${shadow}|${JSON.stringify(photo.settings)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const job = makePrint(photo, { edge, shadow }).then((r) => r.canvas);
  job.catch(() => cache.delete(key));
  cache.set(key, job);
  if (cache.size > 48) cache.delete(cache.keys().next().value!);
  return job;
}
