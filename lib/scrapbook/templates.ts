import type { Align, FontId, FormatId } from "@/lib/types";
import type { SampleId } from "@/lib/print/defaults";
import type { FilmPreset } from "@/lib/film/presets";
import { uid } from "@/lib/utils";
import { decoration } from "./decorations";
import type { BackgroundId, Doc, El, PageSize, PhotoEl, StickerEl, TextEl } from "./types";

type Draft = Omit<PhotoEl, "id"> | Omit<TextEl, "id"> | Omit<StickerEl, "id">;

const P = (format: FormatId, x: number, y: number, w: number, rot = 0): Draft => ({ type: "photo", photoId: null, format, x, y, w, rot });
const T = (text: string, x: number, y: number, w: number, size: number, o: { font?: FontId; color?: string; align?: Align; rot?: number } = {}) =>
  ({ type: "text", text, x, y, w, size, font: o.font ?? "caveat", color: o.color ?? "#4a382c", align: o.align ?? "center", rot: o.rot ?? 0 }) as Draft;
const S = (kind: string, x: number, y: number, scale = 1, rot = 0, color?: number, text?: string) => {
  const d = decoration(kind);
  return { type: "sticker", kind, x, y, w: d.w * scale, h: d.h * scale, rot, color: d.colors[color ?? 0], ...(d.label ? { text: text ?? d.label } : {}) } as Draft;
};

export interface Template {
  id: string;
  name: string;
  note: string;
  size: PageSize;
  background: BackgroundId;
  /** Photos shown in the preview only; the editable page starts with empty slots. */
  samples: [SampleId, FilmPreset["id"]][];
  els: Draft[];
}

export const TEMPLATES: Template[] = [
  {
    id: "travel",
    name: "Travel Memories",
    note: "Tickets, a postmark and four stops",
    size: "portrait",
    background: "vintage",
    samples: [["headland", "warm"], ["street", "original"], ["boat", "retro"], ["lighthouse", "nostalgic"]],
    els: [
      T("the long way round", 440, 150, 860, 96, { font: "belle", rot: -3 }),
      S("underline", 470, 232, 1.5, -3, 4),
      S("postmark", 1010, 200, 1.25, 9, 0, "2026"),
      P("wide", 440, 560, 650, -3.5),
      P("mini", 910, 660, 350, 5),
      S("tape-stripe", 440, 312, 0.95, -5, 2),
      S("tape-plain", 915, 385, 0.85, 8, 5),
      P("square", 345, 1115, 440, 3),
      P("mini", 835, 1215, 370, -4),
      S("clip", 700, 960, 1, -6, 1),
      S("ticket", 410, 1455, 1.15, -5, 0, "Window seat"),
      S("stamp", 1060, 1440, 1.15, 7, 2),
      S("sprig", 105, 1330, 1.05, -14),
      S("arrow", 640, 850, 0.95, 14, 0),
    ],
  },
  {
    id: "friends",
    name: "Best Friends",
    note: "Pinned up like a bedroom wall",
    size: "portrait",
    background: "blush",
    samples: [["hats", "flash"], ["parrots", "flash"], ["sails", "pastel"], ["street", "original"], ["window", "flash"]],
    els: [
      T("us, mostly laughing", 600, 125, 1000, 128, { font: "reenie", rot: -2 }),
      P("mini", 275, 510, 370, -6),
      P("mini", 640, 540, 380, 2.5),
      P("mini", 975, 500, 355, 6),
      S("pin", 262, 250, 0.9, 0, 0), S("pin", 646, 262, 0.9, 0, 1), S("pin", 990, 240, 0.9, 0, 2),
      P("wide", 430, 1080, 620, -3),
      P("square", 900, 1110, 420, 4),
      S("tape-gingham", 400, 846, 1, -6, 3),
      S("tape-dot", 915, 866, 0.9, 8, 2),
      S("heart-trio", 150, 860, 0.95, -8),
      S("tag", 350, 1445, 1.15, -4, 0, "since day one"),
      S("star", 1110, 860, 0.7, 14),
      T("same time next week?", 860, 1470, 600, 72, { font: "caveat", rot: -2 }),
      S("bow", 655, 868, 0.85, 5, 1),
    ],
  },
  {
    id: "couple",
    name: "Couple Memories",
    note: "Pressed flowers and one big moment",
    size: "portrait",
    background: "cream",
    samples: [["island", "nostalgic"], ["window", "warm"], ["pier", "warm"]],
    els: [
      P("polaroid", 540, 545, 720, -2.5),
      S("tape-floral", 540, 105, 1.2, -3),
      S("sprig", 1035, 420, 1.65, 18),
      S("cosmos", 1010, 760, 1.25, 10),
      S("daisy", 1105, 900, 0.75, 0),
      P("mini", 260, 1235, 330, -5),
      P("mini", 625, 1255, 330, 4),
      S("clip", 170, 985, 1, -8, 1),
      T("you, me, and nowhere to be", 1010, 1190, 330, 76, { font: "nothing", align: "left", rot: -4 }),
      S("heart-line", 985, 1430, 0.95, -8),
    ],
  },
  {
    id: "birthday",
    name: "Birthday Moments",
    note: "Cake-table colours, room for five",
    size: "square",
    background: "butter",
    samples: [["parrots", "flash"], ["hats", "flash"], ["window", "pastel"], ["barn", "original"], ["sails", "flash"]],
    els: [
      T("another trip around the sun", 620, 140, 1180, 90, { font: "reenie", rot: -1.5 }),
      S("sun", 1290, 150, 0.95, 10, 0),
      P("polaroid", 700, 720, 580, 1.5),
      P("mini", 235, 560, 320, -7),
      P("mini", 1165, 580, 320, 7),
      P("square", 270, 1085, 360, 4),
      P("square", 1130, 1100, 360, -5),
      S("bow", 700, 355, 1.05, -2),
      S("tape-dot", 240, 315, 0.8, -12, 0), S("tape-dot", 1165, 335, 0.8, 11, 2),
      S("twinkles", 495, 1150, 0.8, 0, 0), S("star", 925, 1160, 0.6, 12, 0),
      S("vintage-label", 700, 1255, 1.15, -2, 2, "Make a wish"),
    ],
  },
  {
    id: "summer",
    name: "Summer Memories",
    note: "Sea air on powder blue",
    size: "landscape",
    background: "sky",
    samples: [["island", "original"], ["sails", "pastel"], ["boat", "warm"], ["pier", "original"]],
    els: [
      P("wide", 470, 440, 730, -3),
      P("mini", 1010, 400, 370, 4),
      P("mini", 1370, 480, 350, -4.5),
      P("wide", 1040, 910, 560, 2.5),
      S("tape-stripe", 470, 160, 1.1, -4, 3), S("tape-stripe", 1012, 118, 0.8, 8, 0),
      S("clip", 1290, 215, 1, 5),
      T("salt in our hair, sand in everything", 380, 885, 600, 92, { font: "caveat", align: "left", rot: -3, color: "#3b5170" }),
      S("sun", 690, 1070, 0.8, 0, 0), S("cloud", 1455, 950, 1.1, 0, 5), S("squiggle", 270, 1065, 1.35, -3, 3),
      S("daisy", 745, 745, 0.75, 10),
    ],
  },
  {
    id: "everyday",
    name: "Everyday Moments",
    note: "A week on squared paper",
    size: "landscape",
    background: "grid",
    samples: [["window", "original"], ["river", "retro"], ["barn", "warm"], ["street", "retro"], ["lighthouse", "original"]],
    els: [
      T("small things, this week", 510, 115, 900, 92, { font: "caveat", align: "left", rot: -1 }),
      P("square", 290, 500, 430, -3),
      P("square", 765, 480, 430, 2),
      P("square", 1240, 505, 430, -1.5),
      S("tape-gingham", 290, 248, 0.8, -5, 1), S("tape-plain", 765, 232, 0.9, 4, 0), S("tape-floral", 1240, 255, 0.8, -3, 2),
      P("wide", 590, 955, 480, -2),
      P("mini", 1040, 945, 285, 4),
      S("note", 215, 960, 1.05, -4, 0, "nothing much"),
      S("lavender", 1345, 980, 1.05, 14),
    ],
  },
  {
    id: "minimal",
    name: "Minimal Journal",
    note: "Two prints, a line of type, lots of air",
    size: "portrait",
    background: "white",
    samples: [["lighthouse", "original"], ["river", "nostalgic"]],
    els: [
      P("mini", 415, 590, 500, 0),
      P("square", 830, 1090, 440, 0),
      T("A quiet Sunday", 350, 1095, 440, 74, { font: "caslon", align: "left" }),
      T("Write a sentence or two here about where you were and who you were with.", 345, 1235, 430, 44, { font: "caslon", align: "left", color: "#7c7771" }),
      S("sprig", 905, 520, 1.5, 8),
      S("tape-plain", 830, 830, 0.8, -2, 5),
    ],
  },
];

export const templateById = (id: string | null) => TEMPLATES.find((t) => t.id === id);

/** A fresh, fully editable page. */
export function docFromTemplate(t: Template): Doc {
  return { size: t.size, background: t.background, name: t.name, els: t.els.map((e) => ({ ...e, id: uid() }) as El) };
}
