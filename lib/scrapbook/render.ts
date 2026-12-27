import type { Photo } from "@/lib/types";
import { loadFont } from "@/lib/print/fonts";
import { printLayout } from "@/lib/print/formats";
import { makePrint } from "@/lib/print/make";
import { drawPrint, drawShadow } from "@/lib/print/render";
import { DEFAULT_FRAME, defaultSettings } from "@/lib/print/defaults";
import type { Quality } from "@/lib/print/source";
import { ctx2d, freeCanvas, makeCanvas } from "@/lib/utils";
import { drawBackground } from "./backgrounds";
import { decoration } from "./decorations";
import { drawPicture, type Source } from "./picture";
import { exportSource } from "./pictures";
import { drawText, effectFonts, textHeight } from "./text";
import { EXPORT_SCALE, PAGE_SIZES, type Doc, type El, type PhotoEl } from "./types";

export type FindPhoto = (id: string | null) => Photo | undefined;

/** The photo as it appears on this page, with the slot's own film format if it has one. */
export function pagePhoto(el: PhotoEl, find: FindPhoto): Photo | undefined {
  const p = find(el.photoId);
  if (!p || !el.format || el.format === p.settings.format) return p;
  return { ...p, settings: { ...p.settings, format: el.format } };
}

function photoLayout(el: PhotoEl, find: FindPhoto) {
  const p = pagePhoto(el, find);
  return printLayout(p?.settings.format ?? el.format ?? "mini", p?.settings.frame ?? DEFAULT_FRAME);
}

/** Height follows from content for instant prints and text. */
export function elementHeight(el: El, find: FindPhoto) {
  if (el.type === "sticker" || el.type === "picture") return el.h;
  if (el.type === "text") return textHeight(el);
  const l = photoLayout(el, find);
  return (el.w * l.h) / l.w;
}

/**
 * Draws one element centred on the origin, unrotated. The editor and the
 * export both call this, which is what makes them match. `image` is the
 * finished print for an instant photo, or the whole photo for a picture.
 */
export function drawElement(ctx: CanvasRenderingContext2D, el: El, find: FindPhoto, image: Source | null) {
  if (el.type === "sticker") {
    ctx.save();
    decoration(el.kind).draw(ctx, el.w, el.h, el.color, el.text);
    ctx.restore();
    return;
  }
  if (el.type === "text") return drawText(ctx, el);
  if (el.type === "picture") return drawPicture(ctx, el, image);
  const h = elementHeight(el, find);
  const l = photoLayout(el, find);
  const p = pagePhoto(el, find);
  const s = el.w / l.w;
  const t = ctx.getTransform();
  ctx.save();
  ctx.translate(-el.w / 2, -h / 2);
  ctx.scale(s, s);
  const k = Math.hypot(t.a, t.b) * s;
  drawShadow(ctx, l, p?.settings.frame.radius ?? DEFAULT_FRAME.radius, p ? p.settings.frame.shadow : 40, k);
  if (image && p) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image.image, 0, 0, l.w, l.h);
  } else {
    drawPrint(ctx, null, { ...defaultSettings(p?.settings.format ?? el.format ?? "mini"), frame: p?.settings.frame ?? DEFAULT_FRAME });
  }
  ctx.restore();
}

export async function loadDocFonts(doc: Doc) {
  const ids = new Set(doc.els.flatMap((e) => (e.type === "text" ? [e.font, ...effectFonts(e.effect)] : [])));
  if (doc.els.some((e) => e.type === "sticker" && (e.text || e.kind === "quote"))) for (const f of ["caveat", "caslon", "poppins", "anton", "abril"] as const) ids.add(f);
  await Promise.all([...ids].map(loadFont));
}

/** Pictures that reach the page edge run on into the bleed, so trimming never shows a white sliver. */
function intoBleed(el: El, w: number, h: number, bleed: number): El {
  if (!bleed || el.type !== "picture" || el.frame !== "none" || el.shape !== "rect" || Math.abs(el.rot) > 0.01) return el;
  const near = (v: number, edge: number) => Math.abs(v - edge) < 3;
  const l = el.x - el.w / 2, r = el.x + el.w / 2, t = el.y - el.h / 2, b = el.y + el.h / 2;
  const L = near(l, 0) ? l - bleed : l, R = near(r, w) ? r + bleed : r, T = near(t, 0) ? t - bleed : t, B = near(b, h) ? b + bleed : b;
  return { ...el, x: (L + R) / 2, y: (T + B) / 2, w: R - L, h: B - T };
}

interface RenderOptions {
  scale?: number;
  quality?: Quality;
  keepEmpty?: boolean;
  /** Extra artwork on every side, in page units. */
  bleed?: number;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}

/** Renders the whole page. Photos are developed one at a time to keep memory low. */
export async function renderPage(doc: Doc, find: FindPhoto, { scale = EXPORT_SCALE, quality = "full", keepEmpty = false, bleed = 0, signal, onProgress }: RenderOptions = {}) {
  await loadDocFonts(doc);
  const page = PAGE_SIZES[doc.size];
  const canvas = makeCanvas((page.w + bleed * 2) * scale, (page.h + bleed * 2) * scale);
  const ctx = ctx2d(canvas);
  ctx.scale(scale, scale);
  drawBackground(ctx, doc.background, page.w + bleed * 2, page.h + bleed * 2, doc.tint);
  ctx.translate(bleed, bleed);
  const total = doc.els.length;
  for (let i = 0; i < total; i++) {
    signal?.throwIfAborted();
    const el = intoBleed(doc.els[i], page.w, page.h, bleed);
    let image: Source | null = null;
    let close = () => {};
    if (el.type === "photo") {
      const p = pagePhoto(el, find);
      if (!p && !keepEmpty) continue;
      if (p) {
        const edge = Math.min(4096, Math.max(el.w, elementHeight(el, find)) * scale);
        const { canvas: c } = await makePrint(p, { edge, quality });
        image = { image: c, width: c.width, height: c.height };
        close = () => freeCanvas(c);
      }
    } else if (el.type === "picture") {
      const p = find(el.photoId);
      if (!p && !keepEmpty) continue;
      if (p) {
        const s = await exportSource(p, el, scale, quality);
        image = s;
        close = s.close;
      }
    }
    ctx.save();
    ctx.translate(el.x, el.y);
    ctx.rotate((el.rot * Math.PI) / 180);
    drawElement(ctx, el, find, image);
    ctx.restore();
    close();
    onProgress?.(i + 1, total);
  }
  return canvas;
}
