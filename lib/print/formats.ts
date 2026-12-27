import type { FormatId, FrameSettings } from "@/lib/types";

/** Real film dimensions in millimetres. */
export interface Format {
  id: FormatId;
  name: string;
  note: string;
  card: [number, number];
  photo: [number, number];
  /** Top border; the sides are centred and the rest falls to the bottom. */
  top: number;
}

export const FORMATS: Format[] = [
  { id: "mini", name: "Instax Mini", note: "The classic pocket portrait", card: [54, 86], photo: [46, 62], top: 7 },
  { id: "square", name: "Instax Square", note: "Even borders, square picture", card: [72, 86], photo: [62, 62], top: 7 },
  { id: "wide", name: "Instax Wide", note: "Landscapes and group shots", card: [108, 86], photo: [99, 62], top: 7 },
  { id: "polaroid", name: "Classic Polaroid", note: "Big bottom border for writing", card: [88, 107], photo: [79, 79], top: 6 },
];

export const formatById = (id: FormatId) => FORMATS.find((f) => f.id === id) ?? FORMATS[0];

export interface PrintLayout {
  w: number;
  h: number;
  px: number;
  py: number;
  pw: number;
  ph: number;
}

/** Card and picture-area rectangle in millimetres, after border customisation. */
export function printLayout(id: FormatId, frame: Pick<FrameSettings, "thickness" | "bottom">): PrintLayout {
  const f = formatById(id);
  const [pw, ph] = f.photo;
  const side = ((f.card[0] - pw) / 2) * frame.thickness;
  const top = f.top * frame.thickness;
  const bottom = (f.card[1] - ph - f.top) * frame.bottom;
  return { w: pw + side * 2, h: top + ph + bottom, px: side, py: top, pw, ph };
}
