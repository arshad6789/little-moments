import type { Align, Crop, FontId, FormatId } from "@/lib/types";

interface Base {
  id: string;
  /** Centre of the element, in page units. */
  x: number;
  y: number;
  w: number;
  /** Degrees. */
  rot: number;
}
export interface PhotoEl extends Base {
  type: "photo";
  /** null is an empty placeholder. */
  photoId: string | null;
  /** Overrides the photo's own film format on this page. */
  format?: FormatId;
}
export interface TextEl extends Base {
  type: "text";
  text: string;
  font: FontId;
  size: number;
  color: string;
  align: Align;
  effect?: TextEffect;
  /** Line spacing multiplier; 1 when absent. */
  leading?: number;
}
export type TextEffect = "none" | "brush" | "strip" | "sticker" | "neon" | "outline" | "ransom";

export type PictureShape = "rect" | "rounded" | "arch" | "oval" | "heart" | "star" | "flower" | "scallop" | "torn";
export type PictureFrame = "none" | "border" | "instant" | "sticker" | "stack" | "stamp" | "film" | "camera" | "player";
export type PictureLook = "natural" | "film" | "mono";

/** A photo set straight into the page, rather than as an instant print. */
export interface PictureEl extends Base {
  type: "picture";
  photoId: string | null;
  h: number;
  shape: PictureShape;
  frame: PictureFrame;
  /** Card or paper colour of the frame. */
  color: string;
  look: PictureLook;
  crop: Crop;
  /** Fixed in the layout: dragging moves the photo inside the frame instead. */
  lock?: boolean;
}
export interface StickerEl extends Base {
  type: "sticker";
  kind: string;
  h: number;
  color: string;
  /** Labels only. */
  text?: string;
}
export type El = PhotoEl | PictureEl | TextEl | StickerEl;
export type SlotEl = PhotoEl | PictureEl;
export const isSlot = (e: El): e is SlotEl => e.type === "photo" || e.type === "picture";

/** "book" is an A-series page, so the same layout prints at A4 and A5. */
export type PageSize = "portrait" | "landscape" | "square" | "book";
export type BackgroundId =
  | "cream" | "beige" | "vintage" | "kraft" | "grid" | "dotted" | "white"
  | "blush" | "sage" | "sky" | "butter" | "lilac"
  | "plain" | "gingham" | "stripes" | "checker" | "hearts" | "glitter" | "denim" | "watercolour" | "newsprint" | "night";

export interface Doc {
  size: PageSize;
  background: BackgroundId;
  /** Replaces the paper's own colour. */
  tint?: string;
  els: El[];
  /** Template it started from, used for the file name. */
  name: string;
}

export const PAGE_SIZES: Record<PageSize, { name: string; w: number; h: number; note: string }> = {
  portrait: { name: "Portrait", w: 1200, h: 1600, note: "3000 × 4000 px" },
  landscape: { name: "Landscape", w: 1600, h: 1200, note: "4000 × 3000 px" },
  square: { name: "Square", w: 1400, h: 1400, note: "3500 × 3500 px" },
  book: { name: "Book page", w: 1200, h: 1697, note: "A4 or A5" },
};
/** Pages are exported at this multiple; about 12 megapixels, within iPhone canvas limits. */
export const EXPORT_SCALE = 2.5;

export type PaperSize = "a4" | "a5";
export const PAPER: Record<PaperSize, { name: string; mm: [number, number]; note: string }> = {
  a4: { name: "A4", mm: [210, 297], note: "Full magazine size" },
  a5: { name: "A5", mm: [148, 210], note: "Half of A4, a small zine" },
};

export interface Album {
  title: string;
  paper: PaperSize;
  pages: Doc[];
}
export const MAX_PAGES = 60;
