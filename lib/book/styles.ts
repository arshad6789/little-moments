import type { Align, FontId, FormatId } from "@/lib/types";
import { DEFAULT_CROP } from "@/lib/print/defaults";
import { decoration } from "@/lib/scrapbook/decorations";
import type { BackgroundId, Doc, El, PhotoEl, PictureEl, PictureFrame, PictureLook, PictureShape, StickerEl, TextEffect, TextEl } from "@/lib/scrapbook/types";
import { PAGE_SIZES } from "@/lib/scrapbook/types";
import { uid } from "@/lib/utils";

type Draft = Omit<PhotoEl, "id"> | Omit<PictureEl, "id"> | Omit<TextEl, "id"> | Omit<StickerEl, "id">;
const { w: W, h: H } = PAGE_SIZES.book;

// ---------- shorthand ----------
interface PicOptions { rot?: number; shape?: PictureShape; frame?: PictureFrame; color?: string; look?: PictureLook; lock?: boolean }
/** A framed photo, placed by its centre. */
const pic = (x: number, y: number, w: number, h: number, o: PicOptions = {}): Draft => ({
  type: "picture", photoId: null, x, y, w, h, rot: o.rot ?? 0, shape: o.shape ?? "rect", frame: o.frame ?? "border", color: o.color ?? "#ffffff", look: o.look ?? "natural", crop: { ...DEFAULT_CROP }, ...(o.lock ? { lock: true } : {}),
});
/** A photo cut into the layout, given by its corners. */
const tile = (x0: number, y0: number, x1: number, y1: number, o: PicOptions = {}) => pic((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, { frame: "none", lock: true, ...o });
const full = (o: PicOptions = {}) => tile(0, 0, W, H, o);
/** An instant print on real film proportions. */
const print = (format: FormatId, x: number, y: number, w: number, rot = 0): Draft => ({ type: "photo", photoId: null, format, x, y, w, rot });
interface TextOptions { font?: FontId; color?: string; align?: Align; rot?: number; effect?: TextEffect; leading?: number }
const text = (t: string, x: number, y: number, w: number, size: number, o: TextOptions = {}): Draft => ({
  type: "text", text: t, x, y, w, size, font: o.font ?? "caveat", color: o.color ?? "#2f2a2b", align: o.align ?? "center", rot: o.rot ?? 0, ...(o.effect ? { effect: o.effect } : {}), ...(o.leading ? { leading: o.leading } : {}),
});
const stick = (kind: string, x: number, y: number, scale = 1, rot = 0, color: number | string = 0, label?: string): Draft => {
  const d = decoration(kind);
  return { type: "sticker", kind, x, y, w: d.w * scale, h: d.h * scale, rot, color: typeof color === "string" ? color : d.colors[color], ...(d.label ? { text: label ?? d.label } : {}) };
};
/** A sticker stretched to an exact size: paper, cloth, rules and shading. */
const sheet = (kind: string, x: number, y: number, w: number, h: number, rot = 0, color: number | string = 0): Draft => {
  const d = decoration(kind);
  return { type: "sticker", kind, x, y, w, h, rot, color: typeof color === "string" ? color : d.colors[color] };
};
/** Film cells laid end to end, so a tilted strip still joins up. */
const strip = (x: number, y: number, w: number, cell: number, n: number, rot: number, look: PictureLook = "natural"): Draft[] =>
  Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * cell, a = (rot * Math.PI) / 180;
    return pic(x - Math.sin(a) * d, y + Math.cos(a) * d, w, cell, { frame: "film", rot, look });
  });

export const STYLE_GROUPS = ["Covers", "One big photo", "Collages", "Film and gadgets", "Words", "Endings"] as const;
export type StyleGroup = (typeof STYLE_GROUPS)[number];
export interface PageStyle {
  id: string;
  name: string;
  group: StyleGroup;
  background: BackgroundId;
  tint?: string;
  els: Draft[];
}

const CREAM = "#fdfaf3";
const INK = "#2f2a2b";

export const PAGE_STYLES: PageStyle[] = [
  // ==================== covers ====================
  {
    id: "cover-star", name: "Cover star", group: "Covers", background: "plain", tint: "#2f2a2b",
    els: [
      full(), sheet("veil-top", 600, 300, 1300, 660), sheet("veil-base", 600, 1360, 1300, 760),
      text("HER ERA", 600, 200, 1190, 296, { font: "abril", color: CREAM }),
      text("The birthday edition", 600, 375, 900, 84, { font: "sacramento", color: CREAM }),
      text("Twenty-something and thriving", 350, 1230, 540, 88, { font: "anton", color: CREAM, align: "left", leading: 1.02 }),
      text("Plus: the stories we promised never to print", 350, 1450, 540, 42, { font: "poppins", color: CREAM, align: "left" }),
      stick("burst", 1020, 1160, 1.05, 10, 1, "one night only"), stick("barcode", 1010, 1545, 1.05, 0, 0, "one of one"),
    ],
  },
  {
    id: "cover-bestie", name: "The bestie issue", group: "Covers", background: "plain", tint: "#c4574f",
    els: [
      text("BESTIE", 600, 265, 1190, 480, { font: "anton", color: "#f6dccf" }),
      pic(600, 945, 760, 960, { shape: "arch", frame: "sticker", color: CREAM }),
      stick("crown", 600, 408, 1.15, -4, "#ebd08a"),
      text("The issue about us", 400, 1575, 640, 62, { font: "poppins", color: CREAM, align: "left" }),
      text("No. 01", 960, 1570, 360, 110, { font: "anton", color: CREAM, align: "right" }),
      stick("burst", 1015, 1290, 1.05, 12, 1, "free hugs inside"),
    ],
  },
  {
    id: "cover-scrap", name: "Scrapbook cover", group: "Covers", background: "kraft",
    els: [
      sheet("torn-scrap", 590, 800, 1000, 1010, -2, 1), pic(610, 780, 820, 830, { rot: 2 }),
      stick("tape-gingham", 610, 352, 1.35, -3, 0),
      text("the book of us", 600, 1400, 1130, 101, { effect: "ransom" }),
      stick("daisy", 175, 1160, 1.25, 8), stick("cosmos", 1035, 1215, 1.05, -14), stick("sprig", 1085, 960, 1.15, 24), stick("clip", 265, 380, 1.15, -10, 1),
      stick("tag", 600, 1575, 1.2, -2, 0, "please return if found"),
      text("2026", 1030, 170, 240, 110, { font: "typewriter", rot: 5 }), stick("postmark", 285, 165, 1.35, -7, 0, "volume 1"),
    ],
  },
  {
    id: "cover-quiet", name: "Quiet cover", group: "Covers", background: "plain", tint: "#f7f1e6",
    els: [
      tile(270, 250, 930, 1070),
      text("Ordinary Days", 600, 1225, 1000, 150, { font: "caslon", color: INK }),
      sheet("rule", 600, 1340, 120, 4, 0, INK),
      text("A year in photographs", 600, 1410, 800, 56, { font: "caslon", color: "#6d5545" }),
      text("2026", 600, 1580, 300, 44, { font: "poppins", color: "#6d5545" }),
    ],
  },
  {
    id: "cover-neon", name: "Neon night", group: "Covers", background: "plain", tint: "#1a1413",
    els: [
      full(), sheet("wash", 600, 848, 1300, 1800, 0, "#1a1413"), sheet("veil-base", 600, 1300, 1300, 900),
      text("all night", 600, 390, 1100, 290, { font: "pacifico", color: "#ff4f7b", effect: "neon", rot: -5 }),
      stick("twinkles", 1000, 640, 1.2, 0, "#ffd9e3"), stick("twinkles", 190, 640, 0.8, 0, "#ffd9e3"),
      text("ONE CITY, FOUR FRIENDS, NO SLEEP", 600, 1400, 1000, 92, { font: "anton", color: CREAM }),
      text("The after-party edition", 600, 1580, 800, 60, { font: "poppins", color: "#ffd9e3" }),
    ],
  },
  {
    id: "cover-sweet", name: "Sweet gingham", group: "Covers", background: "gingham", tint: "#dd8fa2",
    els: [
      pic(600, 780, 940, 940, { shape: "scallop", frame: "sticker" }),
      text("sweet nothings", 600, 1385, 1160, 164, { font: "shrikhand", color: "#b8405c", effect: "sticker", rot: -3 }),
      stick("bow", 600, 268, 1.7, 0, "#c4574f"), stick("cherries", 1040, 1180, 1.35, 10), stick("hydrangea", 170, 1180, 1.25, 12), stick("heart", 1010, 400, 0.95, 12, "#c4574f"),
      stick("vintage-label", 600, 1590, 1.35, 0, 1, "Volume one"),
    ],
  },
  // ==================== one big photo ====================
  {
    id: "torn-headline", name: "Torn headline", group: "One big photo", background: "plain", tint: "#2f2a2b",
    els: [
      full(), sheet("torn-strip", 660, 300, 1340, 270, -4), sheet("torn-strip", 1120, 105, 620, 96, 3), sheet("torn-strip", 190, 560, 640, 96, -5),
      text("still my favourite view", 610, 298, 1120, 112, { font: "marker", rot: -4 }),
      stick("heart", 1040, 440, 0.8, 12, "#c4574f"),
    ],
  },
  {
    id: "full-quote", name: "Photo and a line", group: "One big photo", background: "plain", tint: "#2f2a2b",
    els: [
      full(), sheet("veil-base", 600, 1180, 1300, 1140),
      stick("quote", 175, 1115, 1.3, 0, CREAM),
      text("We never did find the car, but nobody minded.", 600, 1340, 1000, 118, { font: "caslon", color: CREAM, align: "left", leading: 1.08 }),
      text("Write who said it, and when", 600, 1595, 1000, 46, { font: "poppins", color: CREAM, align: "left" }),
    ],
  },
  {
    id: "doodled", name: "Doodled on", group: "One big photo", background: "plain", tint: "#2f2a2b",
    els: [
      full(), stick("crown", 600, 330, 1.9, -6, CREAM), stick("heart-rain", 230, 390, 1.35, -8, "#ff9db5"), stick("swirl", 1010, 280, 1.2, 0, CREAM), stick("sparks", 950, 610, 1.4, 50, CREAM),
      stick("star-line", 1040, 900, 1.3, 10, CREAM), stick("arrow", 260, 1190, 1.5, -12, CREAM),
      text("look at you", 640, 1420, 1000, 210, { font: "reenie", color: CREAM, rot: -4 }), stick("underline", 640, 1550, 2.2, -4, "#ff9db5"),
    ],
  },
  {
    id: "framed", name: "Framed print", group: "One big photo", background: "cream",
    els: [
      pic(600, 760, 920, 1180, { color: "#ffffff" }),
      stick("corner", 176, 206, 1.25, 0, 1), stick("corner", 1024, 206, 1.25, 90, 1), stick("corner", 1024, 1314, 1.25, 180, 1), stick("corner", 176, 1314, 1.25, 270, 1),
      text("the one we always come back to", 600, 1465, 1040, 80, { font: "belle" }), text("December 2026", 600, 1585, 600, 44, { font: "typewriter", color: "#6d5545" }),
    ],
  },
  {
    id: "cutouts", name: "Cut-outs", group: "One big photo", background: "plain", tint: "#2f2a2b",
    els: [
      full(), pic(320, 470, 520, 520, { shape: "flower", frame: "sticker", rot: -6 }), pic(865, 1160, 560, 760, { shape: "arch", frame: "sticker", rot: 5 }),
      text("xoxo", 875, 380, 560, 220, { font: "marker", color: "#ff7fa5", effect: "sticker", rot: 8 }), stick("chevrons", 330, 860, 1.4, -8, "#ff9db5"),
      stick("smile-star", 250, 1360, 1.4, -10), stick("butterfly", 575, 740, 1, 12), stick("heart-trio", 1050, 700, 1, 8, "#ff7fa5"),
    ],
  },
  {
    id: "two-halves", name: "Two halves", group: "One big photo", background: "plain", tint: "#fdfbf6",
    els: [
      tile(0, 0, W, 860), tile(0, 837, W, H), sheet("torn-strip", 600, 848, 1340, 220, -1.5),
      text("same place, one year apart", 600, 846, 1120, 78, { font: "reenie", rot: -1.5 }), stick("tape-stripe", 150, 700, 1, -22, 2),
    ],
  },
  // ==================== collages ====================
  {
    id: "blue-check", name: "Blue check", group: "Collages", background: "watercolour",
    els: [
      sheet("gingham", 760, 420, 980, 820, 3), sheet("gingham", 330, 1420, 760, 620, -4),
      pic(800, 520, 640, 780, { rot: 3 }), pic(330, 400, 500, 520, { rot: -4 }), pic(385, 1180, 600, 720, { rot: -2 }),
      sheet("torn-scrap", 885, 1290, 540, 620, 3, 0), text("my other half", 885, 1290, 420, 132, { effect: "ransom", rot: 2 }),
      stick("eye", 560, 780, 1.4), stick("denim-star", 590, 1580, 1.2, -8), stick("hydrangea", 1080, 160, 1.45, 10, 1), stick("bow", 655, 985, 0.9, -8, "#4f6f9f"),
    ],
  },
  {
    id: "four-and-note", name: "Four and a note", group: "Collages", background: "plain", tint: "#2f2a2b",
    els: [
      tile(0, 0, 600, 848), tile(600, 0, W, 848), tile(0, 848, 600, H), tile(600, 848, W, H),
      text("Four photos, one afternoon, and the kind of laughing that hurts the next day.", 600, 848, 660, 50, { font: "poppins", effect: "brush", leading: 0.94 }),
      text("love", 290, 190, 480, 200, { font: "pacifico", color: "#ff4058", effect: "neon", rot: -8 }), stick("smile-star", 990, 190, 1.25, 8),
    ],
  },
  {
    id: "five-mosaic", name: "Five up", group: "Collages", background: "plain", tint: "#ffffff",
    els: [
      tile(0, 0, 740, 1000), tile(756, 0, W, 492), tile(756, 508, W, 1000), tile(0, 1016, 592, H), tile(608, 1016, W, H),
      stick("daisy", 748, 1008, 1.35),
    ],
  },
  {
    id: "six-tiles", name: "Six tiles", group: "Collages", background: "plain", tint: "#f3d9d3",
    els: [
      ...[0, 1, 2].flatMap((r) => [0, 1].map((c) => pic(328 + c * 544, 300 + r * 478, 504, 440, { shape: "rounded", frame: "none", lock: true }))),
      text("six good things", 600, 1597, 1000, 120, { font: "shrikhand", color: "#b8405c" }), stick("heart", 600, 540, 0.95, 8, "#c4574f"), stick("smiley", 600, 1018, 0.9, 0),
    ],
  },
  {
    id: "photo-wall", name: "Photo wall", group: "Collages", background: "white",
    els: [
      ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => pic(222 + c * 378, 330 + r * 440, 340, 400, { rot: [-2, 1.5, 2.5, 1, -2, -1, 2, -1.5, 1.5][r * 3 + c], color: "#ffffff" }))),
      ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => stick(["tape-plain", "tape-dot", "tape-stripe"][(r + c) % 3], 222 + c * 378, 135 + r * 440, 0.5, [-6, 5, -3][(r + c) % 3], (r * 3 + c) % 5))),
      text("everyone who made it a good one", 600, 1570, 1100, 78, { font: "nothing" }),
    ],
  },
  {
    id: "scatter", name: "Tipped out of a box", group: "Collages", background: "beige",
    els: [
      print("square", 330, 370, 520, -8), print("mini", 875, 440, 440, 6), print("wide", 545, 885, 760, -3), print("mini", 300, 1310, 420, 5), print("polaroid", 845, 1290, 560, -5),
      stick("tape-floral", 330, 90, 1, -10, 0), stick("clip", 1000, 125, 1.15, 10), stick("star", 560, 1240, 0.9, 12), stick("cosmos", 1080, 850, 0.95),
      text("hold on to these", 600, 1608, 800, 76, { font: "typewriter", effect: "strip", rot: -2 }),
    ],
  },
  {
    id: "torn-trio", name: "Torn trio", group: "Collages", background: "plain", tint: "#fdfbf6",
    els: [
      tile(500, 330, W, 1420), tile(0, 760, 560, 1420), sheet("torn-side", 270, 420, 560, 900, 0), sheet("torn-top", 600, 160, 1320, 420, -1), sheet("torn-strip", 556, 1090, 760, 74, 90), sheet("torn-base", 600, 1560, 1330, 340, 0, 3),
      text("THESE TWO", 600, 185, 1160, 236, { font: "limelight", color: "#b4533c" }),
      text("Here is where you write the thing you would never say out loud, because they would tease you about it for a decade.", 265, 560, 400, 45, { font: "poppins", color: "#8f4331" }),
      stick("cosmos", 520, 770, 1.4, 12, "#e59a5f"), stick("cosmos", 1035, 1425, 1.5, -20, "#9fb8c9"), text("est. whenever we met", 480, 1590, 800, 92, { font: "sacramento", color: "#3b5170" }),
    ],
  },
  {
    id: "big-and-three", name: "One and three", group: "Collages", background: "cream",
    els: [
      tile(70, 70, 1130, 960), tile(70, 990, 410, 1390), tile(430, 990, 770, 1390), tile(790, 990, 1130, 1390),
      text("The long weekend", 600, 1485, 1060, 100, { font: "caslon", align: "left" }), text("Two lines about where you went, what went wrong, and what you ate afterwards.", 600, 1597, 1060, 46, { font: "poppins", color: "#6d5545", align: "left" }),
    ],
  },
  {
    id: "hearts", name: "Hearts", group: "Collages", background: "hearts",
    els: [
      pic(600, 570, 900, 830, { shape: "heart", frame: "sticker" }), pic(300, 1200, 480, 445, { shape: "heart", frame: "sticker", rot: -10 }), pic(885, 1200, 480, 445, { shape: "heart", frame: "sticker", rot: 10 }),
      text("soft spot", 600, 1520, 1000, 210, { font: "pacifico", color: "#c4574f", effect: "sticker" }), stick("bow", 600, 985, 1.1, 0, "#c4574f"), stick("cherries", 1070, 190, 1.05, 8),
    ],
  },
  {
    id: "bubbles", name: "Bubbles", group: "Collages", background: "plain", tint: "#ebd08a",
    els: [
      pic(410, 470, 700, 700, { shape: "oval", frame: "sticker" }), pic(935, 330, 410, 410, { shape: "oval", frame: "sticker" }), pic(850, 970, 610, 610, { shape: "oval", frame: "sticker" }), pic(300, 1160, 500, 500, { shape: "oval", frame: "sticker" }),
      stick("smiley", 995, 635, 1.2, 10), stick("smiley", 560, 1360, 0.95, -10, 1), stick("sun", 130, 130, 1.3, 0, "#c4574f"), text("golden hour people", 600, 1560, 1140, 122, { font: "shrikhand", color: "#a8432f" }),
    ],
  },
  {
    id: "arches", name: "Garden arches", group: "Collages", background: "sage",
    els: [
      pic(345, 560, 540, 860, { shape: "arch", frame: "border", color: CREAM }), pic(875, 660, 480, 760, { shape: "arch", frame: "border", color: CREAM }), pic(600, 1290, 960, 460, { frame: "border", color: CREAM }),
      stick("sprig", 105, 975, 1.2, -16), stick("lavender", 1105, 1120, 1.1, 14), stick("daisy", 610, 975, 1.1), text("slow mornings", 600, 1608, 900, 112, { font: "sacramento", color: "#4c5a3b" }),
    ],
  },
  {
    id: "postcards", name: "Postage due", group: "Collages", background: "sky",
    els: [
      pic(340, 390, 520, 640, { frame: "stamp", rot: -4 }), pic(860, 470, 540, 660, { frame: "stamp", rot: 3 }), pic(410, 1140, 680, 520, { frame: "stamp", rot: 2 }), pic(925, 1150, 400, 500, { frame: "stamp", rot: -5 }),
      stick("postmark", 610, 720, 1.7, -10, 0, "2026"), stick("ticket", 900, 1535, 1.2, -4, 0, "Window seat"), text("wish you were here", 370, 1540, 620, 124, { font: "belle", rot: -4, color: "#3b5170" }), stick("denim-star", 1070, 110, 0.9, 12),
    ],
  },
  {
    id: "pressed", name: "Pressed flowers", group: "Collages", background: "cream",
    els: [
      sheet("torn-scrap", 540, 660, 880, 1080, -3, 1), pic(560, 640, 720, 900, { rot: -2 }), print("mini", 940, 1210, 420, 6),
      stick("sprig", 1040, 560, 2, 16), stick("cosmos", 1020, 880, 1.4), stick("tulip", 145, 1230, 1.6, -10), stick("lavender", 330, 1290, 1.45, 8), stick("tape-floral", 560, 188, 1.25, -4, 0),
      text("you, me, and nowhere to be", 500, 1590, 940, 80, { font: "nothing", rot: -2 }),
    ],
  },
  // ==================== film and gadgets ====================
  {
    id: "camera-roll", name: "Camera roll", group: "Film and gadgets", background: "glitter",
    els: [
      pic(395, 260, 700, 440, { frame: "camera", color: "#a9a7a1", rot: -3 }), ...strip(945, 440, 390, 330, 2, 4),
      pic(370, 935, 660, 540, { frame: "instant", color: CREAM }), text("happiness", 370, 575, 640, 150, { font: "pacifico", color: "#ffffff", rot: -4 }), pic(840, 1260, 560, 620, { frame: "stack", color: "#ffffff", rot: 7 }), stick("clip", 880, 930, 1.15, 14),
      text("Write the birthday message here. Keep it short, or do not, it is your page.", 300, 1440, 460, 48, { font: "poppins", color: "#8c3f55", leading: 1.05 }),
    ],
  },
  {
    id: "now-playing", name: "Now playing", group: "Film and gadgets", background: "plain", tint: "#2f2a2b",
    els: [
      full(), sheet("wash", 600, 848, 1300, 1800, 0, "#1a1413"), pic(600, 850, 820, 1300, { frame: "player", color: "#2a2422" }),
      text("Our song", 600, 1082, 690, 62, { font: "poppins", color: CREAM, align: "left" }),
    ],
  },
  {
    id: "contact-sheet", name: "Contact sheet", group: "Film and gadgets", background: "plain", tint: "#1d1918",
    els: [
      ...[0, 1, 2].flatMap((c) => strip(224 + c * 376, 790, 352, 340, 4, 0, "mono")), stick("loop", 600, 620, 1.55, 4, "#e8604c"),
      text("roll 12, all keepers", 600, 1580, 1000, 110, { font: "reenie", color: "#e8604c", rot: -1 }),
    ],
  },
  {
    id: "photo-booth", name: "Photo booth", group: "Film and gadgets", background: "checker", tint: "#d9718f",
    els: [
      sheet("rule", 360, 780, 460, 1420, -4, "#ffffff"), sheet("rule", 850, 830, 460, 1420, 3, "#ffffff"),
      ...[0, 1, 2, 3].map((i) => { const a = (-4 * Math.PI) / 180, d = -500 + i * 330; return pic(360 - Math.sin(a) * d, 780 + Math.cos(a) * d, 400, 310, { frame: "none", rot: -4, look: "mono" }); }),
      ...[0, 1, 2, 3].map((i) => { const a = (3 * Math.PI) / 180, d = -500 + i * 330; return pic(850 - Math.sin(a) * d, 830 + Math.cos(a) * d, 400, 310, { frame: "none", rot: 3, look: "mono" }); }),
      stick("heart", 610, 330, 1.35, 10, "#c4574f"), stick("smile-star", 600, 1190, 1.2, -8), text("say cheese", 600, 1595, 1000, 180, { font: "shrikhand", color: "#b8405c", effect: "sticker", rot: -2 }),
    ],
  },
  {
    id: "mixtape", name: "Side A", group: "Film and gadgets", background: "stripes", tint: "#cdbfd6",
    els: [
      stick("vinyl", 850, 440, 2.75, 0, "#c4574f"), pic(420, 470, 680, 680, { rot: -3 }), sheet("lined", 610, 1235, 940, 760, 1.5),
      text("Side A", 640, 935, 760, 120, { font: "marker", align: "left", rot: 1.5 }),
      text("1  the one from the car\n2  the one we got wrong\n3  the one at the wedding\n4  yours, on repeat", 665, 1275, 730, 80, { align: "left", rot: 1.5, leading: 1.12 }),
      stick("tape-stripe", 610, 858, 1, -2, 3), stick("twinkles", 1040, 1500, 1.1, 0, "#a65a5e"),
    ],
  },
  {
    id: "film-diary", name: "Film diary", group: "Film and gadgets", background: "newsprint",
    els: [
      pic(600, 520, 1020, 800, { rot: -1.5 }), ...strip(600, 1235, 430, 400, 3, 84),
      stick("tape-plain", 200, 130, 1.1, -24, 5), stick("tape-plain", 1010, 120, 1.1, 20, 5), text("frame by frame", 600, 1592, 1000, 110, { font: "typewriter", effect: "strip" }),
    ],
  },
  // ==================== words ====================
  {
    id: "letter", name: "A letter", group: "Words", background: "kraft",
    els: [
      sheet("lined", 580, 850, 1000, 1500, -1.2, 1), print("mini", 960, 400, 350, 7), stick("clip", 900, 130, 1.25, 4, 1),
      text("Dear you,", 470, 230, 620, 130, { font: "homemade", align: "left", rot: -1.2 }),
      text("I have started this\nletter four times.\n\nTell them what you noticed first. Tell them about the day you knew they would be around for a while.\n\nThen thank them for one small thing they have almost certainly forgotten.", 600, 880, 800, 68, { font: "nothing", align: "left", rot: -1.2, leading: 1.18 }),
      text("Always,", 400, 1490, 400, 110, { font: "homemade", align: "left", rot: -1.2 }), stick("sprig", 1040, 1400, 1.5, 18), stick("daisy", 960, 1560, 0.95),
    ],
  },
  {
    id: "cut-letters", name: "Cut letters", group: "Words", background: "newsprint", tint: "#efe6d6",
    els: [
      text("home is wherever you are", 600, 480, 1100, 144, { effect: "ransom", leading: 1.05 }), pic(330, 1230, 520, 640, { rot: -4 }), pic(870, 1260, 520, 560, { rot: 4, look: "mono" }),
      stick("tape-gingham", 330, 910, 0.95, -8, 0), stick("tape-stripe", 870, 985, 0.95, 6, 2), stick("heart-line", 1010, 130, 1.4, 10, "#c4574f"),
    ],
  },
  {
    id: "ten-things", name: "Ten things", group: "Words", background: "plain", tint: "#f3d9d3",
    els: [
      text("ten things", 470, 185, 860, 176, { font: "shrikhand", color: "#b8405c", align: "left" }), text("I like about you", 420, 330, 760, 104, { font: "sacramento", color: "#8c3357", align: "left" }),
      text("1  your terrible parking\n2  how you answer the phone\n3  the laugh, obviously\n4  you remember birthdays\n5  you never remember keys\n6  the voice notes\n7  your playlists\n8  how you tell a story\n9  you always show up\n10  you will read this twice", 400, 960, 640, 56, { font: "poppins", color: "#5d2f3b", align: "left", leading: 1.62 }),
      pic(975, 560, 380, 480, { rot: 5 }), pic(955, 1130, 400, 500, { rot: -4 }), stick("heart-trio", 1020, 200, 1.2, 0, "#c4574f"), stick("cherries", 970, 1490, 1.2, -6),
    ],
  },
  {
    id: "then-now", name: "Then and now", group: "Words", background: "beige",
    els: [
      pic(430, 470, 700, 640, { rot: -3, look: "mono" }), pic(770, 1190, 700, 640, { rot: 3 }),
      text("how it started", 860, 190, 560, 110, { font: "typewriter", effect: "strip", rot: 3 }), text("how it’s going", 340, 1530, 600, 110, { font: "typewriter", effect: "strip", rot: -3 }),
      stick("arrow", 930, 720, 1.8, 40), stick("tape-floral", 430, 165, 1.1, -8, 0), stick("tape-floral", 770, 885, 1.1, 5, 1), stick("heart", 250, 960, 1, -10, "#c4574f"),
    ],
  },
  {
    id: "interview", name: "The interview", group: "Words", background: "plain", tint: "#ffffff",
    els: [
      tile(0, 0, W, 800), text("“I peaked at the airport.”", 600, 975, 1040, 134, { font: "abril", align: "left", leading: 0.96 }), sheet("rule", 180, 1160, 200, 8, 0, "#c4574f"),
      text("In which our favourite person answers the questions nobody asked, over one long lunch.", 600, 1240, 1040, 48, { font: "poppins", color: "#c4574f", align: "left" }),
      text("Start with where you were sitting. Say what they ordered, and whether they shared it. Readers like detail, and so will they in ten years.", 330, 1480, 500, 38, { font: "caslon", align: "left", leading: 1.25 }),
      text("Then let them talk. Write down the exact words, even the silly ones. Especially the silly ones. End on the bit that made you both stop laughing.", 870, 1480, 500, 38, { font: "caslon", align: "left", leading: 1.25 }),
    ],
  },
  {
    id: "profile", name: "The profile", group: "Words", background: "gingham", tint: "#a9ba90",
    els: [
      sheet("graph", 600, 860, 1060, 1560, 0, 0), pic(380, 480, 520, 620, { rot: -3 }), stick("clip", 230, 170, 1.15, -8), text("the basics", 850, 250, 540, 104, { font: "marker", rot: 3 }),
      stick("crown", 850, 420, 1.3, -6), stick("smiley", 850, 640, 1.35, 8),
      ...[["Known as", "a nickname"], ["Always found", "near the food"], ["Never without", "a phone charger"], ["Hidden talent", "sleeping anywhere"]].flatMap(([q, a], i) => [
        text(q, 320, 960 + i * 138, 400, 56, { font: "typewriter", align: "left", color: "#66704a" }), text(a, 815, 955 + i * 138, 560, 76, { align: "left" }),
      ]),
      text("ten out of ten, would befriend again", 600, 1540, 1000, 66, { font: "reenie", color: "#c4574f", rot: -1 }),
    ],
  },
  {
    id: "messages", name: "Messages", group: "Words", background: "plain", tint: "#cfe0ee",
    els: [
      pic(870, 385, 500, 600, { shape: "rounded", frame: "border" }), text("the group chat", 325, 330, 540, 150, { font: "shrikhand", color: "#3b5170", rot: -4, leading: 0.92 }),
      stick("bubble-left", 330, 760, 1.25, 0, 2, "are you home yet?"), stick("bubble-right", 850, 910, 1.25, 0, 0, "five minutes away"), stick("bubble-left", 390, 1060, 1.45, 0, 2, "you said that an hour ago"), stick("bubble-right", 810, 1205, 1.4, 0, 0, "bring snacks and forgive me"),
      pic(340, 1475, 480, 370, { shape: "rounded", frame: "border" }), stick("smile-star", 900, 1475, 1.5, 8),
    ],
  },
  {
    id: "twelve-months", name: "Twelve months", group: "Words", background: "plain", tint: "#f7f1e6",
    els: [
      text("the year", 600, 140, 1000, 160, { font: "abril" }),
      ...["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].flatMap((m, i) => {
        const x = 222 + (i % 3) * 378, y = 390 + Math.floor(i / 3) * 352;
        return [pic(x, y, 340, 250, { frame: "none", lock: true }), text(m, x, y + 160, 340, 46, { font: "sacramento", color: "#6d5545" })];
      }),
    ],
  },
  {
    id: "contents", name: "In this issue", group: "Words", background: "plain", tint: "#ffffff",
    els: [
      tile(560, 0, W, H), text("IN THIS ISSUE", 290, 250, 470, 170, { font: "anton", align: "left", leading: 0.98 }), sheet("rule", 120, 480, 130, 10, 0, "#c4574f"),
      ...[["2", "The beginning"], ["4", "People we love"], ["6", "That one trip"], ["8", "Songs on repeat"], ["10", "Things we ate"], ["12", "What comes next"]].flatMap(([n, t], i) => [
        text(n, 110, 600 + i * 158, 120, 116, { font: "abril", color: "#c4574f", align: "left" }), text(t, 370, 604 + i * 158, 330, 50, { font: "caslon", align: "left" }),
      ]),
      text("Printed in a very limited run of one.", 290, 1590, 470, 38, { font: "poppins", color: "#7c7771", align: "left" }),
    ],
  },
  {
    id: "wishes", name: "Birthday wishes", group: "Words", background: "stripes", tint: "#f0c6c8",
    els: [
      sheet("torn-scrap", 600, 1160, 1040, 880, 1, 0), pic(600, 480, 760, 620, { frame: "instant", rot: -2 }), stick("balloons", 1050, 390, 1.55, 8), stick("balloons", 140, 400, 1.25, -8, 3),
      text("happy birthday", 600, 935, 980, 180, { font: "pacifico", color: "#c4574f" }), text("May the cake be soft, the candles few, and the photos kind. Write your own wish here before they turn the page.", 600, 1235, 800, 58, { font: "poppins", color: "#5d2f3b", leading: 1.05 }),
      stick("cupcake", 980, 1470, 1.3, 6), stick("twinkles", 215, 1480, 1.2, 0, "#c79a4b"),
    ],
  },
  // ==================== endings ====================
  {
    id: "to-be-continued", name: "To be continued", group: "Endings", background: "night",
    els: [
      pic(600, 640, 700, 760, { shape: "oval", frame: "border", color: CREAM }), stick("moon", 1010, 230, 1.7, 0, "#f3e3b0"),
      text("to be continued", 600, 1200, 1060, 200, { font: "sacramento", color: "#f7f1e6" }), text("Here is to the next hundred photographs.", 600, 1370, 800, 54, { font: "caslon", color: "#e4d9ea" }), stick("twinkles", 200, 990, 1.2, 0, "#f3e3b0"),
    ],
  },
  {
    id: "credits", name: "Starring", group: "Endings", background: "plain", tint: "#1d1918",
    els: [
      tile(0, 0, W, 700, { look: "mono" }), sheet("veil-base", 600, 470, 1300, 480, 0, "#1d1918"), text("STARRING", 600, 800, 1100, 190, { font: "limelight", color: "#ebd9a0" }),
      text("Name one\nName two\nName three", 600, 1060, 900, 86, { font: "caslon", color: CREAM, leading: 1.12 }), text("Snacks by\nPhotographs by\nBad ideas by", 600, 1390, 900, 60, { font: "poppins", color: "#c9b08c", leading: 1.3 }), text("No friendships were harmed in the making of this book.", 600, 1610, 900, 40, { font: "poppins", color: "#8d8178" }),
    ],
  },
  {
    id: "back-cover", name: "Back cover", group: "Endings", background: "plain", tint: "#e6b8b4",
    els: [
      pic(600, 610, 560, 700, { shape: "arch", frame: "border", color: CREAM }), text("made for you, by hand", 600, 1110, 1000, 130, { font: "sacramento", color: "#7a2f45" }),
      text("Copy number one of one. Not for resale, not for lending, best read on the floor with the phone switched off.", 600, 1300, 760, 44, { font: "poppins", color: "#7a2f45" }), stick("barcode", 990, 1540, 1.15, 0, 0, "priceless"), stick("bow", 600, 260, 1.05, 0, "#c4574f"),
    ],
  },
];

const byId = new Map(PAGE_STYLES.map((s) => [s.id, s]));
export const styleById = (id: string) => byId.get(id) ?? PAGE_STYLES[0];
export const slotCount = (s: PageStyle) => s.els.filter((e) => e.type === "picture" || e.type === "photo").length;

/** A fresh, fully editable page in this style. */
export const pageFromStyle = (s: PageStyle): Doc => ({ size: "book", background: s.background, ...(s.tint ? { tint: s.tint } : {}), name: s.name, els: s.els.map((e) => ({ ...e, id: uid() }) as El) });
export const blankPage = (): Doc => ({ size: "book", background: "cream", name: "Blank page", els: [] });
