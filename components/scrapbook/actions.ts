import type { Photo } from "@/lib/types";
import { isSlot, PAGE_SIZES, type Doc, type PictureEl, type SlotEl } from "@/lib/scrapbook/types";
import { pictureRect } from "@/lib/scrapbook/picture";
import { decoration } from "@/lib/scrapbook/decorations";
import type { TextEffect } from "@/lib/scrapbook/types";
import type { FontId } from "@/lib/types";
import { DEFAULT_CROP } from "@/lib/print/defaults";
import { formatById, printLayout } from "@/lib/print/formats";
import { addEl, goToPage, patchAlbum, patchDoc, patchEl, select, useBook } from "@/lib/store/scrapbook";
import { toast } from "@/lib/store/feedback";
import { clamp } from "@/lib/utils";
import { findPhoto } from "./usePhotoFinder";

const page = () => PAGE_SIZES[useBook.getState().doc?.size ?? "portrait"];

/** New items land near the middle, stepped so they don't stack exactly. */
function spot() {
  const n = useBook.getState().doc?.els.length ?? 0;
  const { w, h } = page();
  return { x: w / 2 + ((n % 5) - 2) * w * 0.07, y: h * 0.45 + ((n % 4) - 1.5) * h * 0.06 };
}
const tilt = () => Math.round((Math.random() * 10 - 5) * 10) / 10;

export const emptyIn = (doc: Doc | null) => (doc?.els ?? []).filter((e): e is SlotEl => isSlot(e) && !findPhoto(e.photoId));
export const emptySlots = () => emptyIn(useBook.getState().doc);

/** Soft shading and colour washes laid over a photo to keep lettering readable. */
export const isShading = (e: Doc["els"][number]) => e.type === "sticker" && /^(veil|wash)/.test(e.kind);

export type AddAs = "print" | "picture";

/** Puts a photo in the chosen frame, else the next empty frame, else adds a new one. */
export function placePhoto(photo: Photo, into?: string, as: AddAs = "print") {
  const slots = emptySlots();
  const target = into ?? slots[0]?.id;
  if (target) {
    putPhoto(target, photo);
    const next = emptySlots()[0];
    if (into && next) select(next.id);
    else if (!into) select(null);
    return;
  }
  const { w, h } = page();
  if (as === "picture") {
    const s = Math.min((w * 0.5) / photo.width, (h * 0.42) / photo.height);
    addEl({ type: "picture", photoId: photo.id, ...spot(), w: photo.width * s, h: photo.height * s, rot: 0, shape: "rect", frame: "border", color: "#ffffff", look: "natural", crop: { ...DEFAULT_CROP } });
    return;
  }
  const l = printLayout(photo.settings.format, photo.settings.frame);
  addEl({ type: "photo", photoId: photo.id, ...spot(), w: Math.min(w * 0.42, ((h * 0.4) / l.h) * l.w), rot: tilt() });
}

/** A new photo starts centred, whatever the last one's crop was. */
export function putPhoto(id: string, photo: Photo) {
  const el = useBook.getState().doc?.els.find((e) => e.id === id);
  patchEl(id, el?.type === "picture" ? { photoId: photo.id, crop: { ...DEFAULT_CROP } } : { photoId: photo.id });
}

function slotShape(s: SlotEl) {
  if (s.type === "picture") {
    const r = pictureRect(s.frame, s.w, s.h);
    return r.w / r.h;
  }
  const [w, h] = formatById(s.format ?? "mini").photo;
  return w / h;
}

/** Fills empty frames across pages. Order is kept roughly, but each frame takes the nearby photo that suits its shape. */
function fill(pages: Doc[], photos: Photo[]) {
  const used = new Set(pages.flatMap((d) => d.els.map((e) => (isSlot(e) ? e.photoId : null))));
  const queue = photos.filter((p) => !used.has(p.id));
  if (!queue.length) queue.push(...photos);
  let count = 0;
  const next = pages.map((d) => {
    const picks = new Map<string, string>();
    for (const s of emptyIn(d)) {
      if (!queue.length) break;
      const want = slotShape(s);
      const miss = (p: Photo) => Math.abs(Math.log(p.width / p.height / want));
      const near = queue.slice(0, 8);
      const best = near.reduce((a, b) => (miss(b) < miss(a) - 0.05 ? b : a));
      queue.splice(queue.indexOf(best), 1);
      picks.set(s.id, best.id);
    }
    if (!picks.size) return d;
    count += picks.size;
    return { ...d, els: d.els.map((e) => (picks.has(e.id) ? { ...e, photoId: picks.get(e.id)!, ...(e.type === "picture" ? { crop: { ...DEFAULT_CROP } } : {}) } : e)) as Doc["els"] };
  });
  return { next, count };
}
const filled = (n: number) => toast(n === 1 ? "1 frame filled" : `${n} frames filled`);

export function fillSlots(photos: Photo[]) {
  const { doc } = useBook.getState();
  if (!doc || !photos.length) return;
  const { next, count } = fill([doc], photos);
  patchDoc({ els: next[0].els });
  select(null);
  filled(count);
}
export function fillBook(photos: Photo[]) {
  const { album } = useBook.getState();
  if (!album || !photos.length) return;
  const { next, count } = fill(album.pages, photos);
  patchAlbum({ pages: next });
  select(null);
  filled(count);
}

/** Inside pages whose frames are all still empty. The covers always stay. */
export const unusedPages = (pages: Doc[]) => pages.flatMap((d, i) => {
  const slots = d.els.filter(isSlot).length;
  return i > 0 && i < pages.length - 1 && slots > 0 && emptyIn(d).length === slots ? [i] : [];
});
export function dropUnusedPages() {
  const { album } = useBook.getState();
  if (!album) return;
  const drop = unusedPages(album.pages);
  goToPage(0);
  patchAlbum({ pages: album.pages.filter((_, i) => !drop.includes(i)) });
  toast(`${drop.length === 1 ? "1 page" : `${drop.length} pages`} removed. Undo brings ${drop.length === 1 ? "it" : "them"} back.`);
}

export function addSticker(kind: string) {
  const d = decoration(kind);
  addEl({ type: "sticker", kind, ...spot(), w: d.w, h: d.h, rot: d.group === "Torn paper" || d.group === "Magazine" ? 0 : tilt(), color: d.colors[0], ...(d.label ? { text: d.label } : {}) });
}

export function addText(text: string, style: { font: FontId; size: number; effect?: TextEffect; color?: string }) {
  addEl({ type: "text", text, ...spot(), w: Math.min(page().w * 0.7, 780), rot: 0, color: "#4a382c", align: "center", ...style });
}

export function scaleEl(id: string, factor: number, from: { w: number; h?: number; size?: number }, gesture: string) {
  const el = useBook.getState().doc?.els.find((e) => e.id === id);
  if (!el) return;
  const f = clamp(from.w * factor, 24, page().w * 1.8) / from.w;
  patchEl(id, el.type === "sticker" || el.type === "picture" ? { w: from.w * f, h: from.h! * f } : el.type === "text" ? { w: from.w * f, size: from.size! * f } : { w: from.w * f }, gesture);
}

/** Uses one look for every picture in the book, or just this page in the scrapbook. */
export function lookEverywhere(look: PictureEl["look"]) {
  const { workspace, album, doc } = useBook.getState();
  const apply = (d: Doc): Doc => ({ ...d, els: d.els.map((e) => (e.type === "picture" ? { ...e, look } : e)) });
  if (workspace === "book" && album) patchAlbum({ pages: album.pages.map(apply) });
  else if (doc) patchDoc({ els: apply(doc).els });
  toast(workspace === "book" ? "Applied to every photo in the book" : "Applied to every photo on the page");
}
