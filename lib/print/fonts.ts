import type { FontId } from "@/lib/types";

interface Font {
  id: FontId;
  name: string;
  family: string;
  /** Evens out the very different x-heights. */
  scale: number;
  weight?: number;
  /** Offered for captions on instant prints as well as on pages. */
  caption?: boolean;
}

export const FONTS: Font[] = [
  { id: "caveat", name: "Everyday pen", family: "Caveat", scale: 1.08, caption: true },
  { id: "reenie", name: "Quick marker", family: "Reenie Beanie", scale: 1.24, caption: true },
  { id: "nothing", name: "Letter to a friend", family: "Nothing You Could Do", scale: 0.8, caption: true },
  { id: "homemade", name: "Fountain pen", family: "Homemade Apple", scale: 0.68, caption: true },
  { id: "belle", name: "Old postcard", family: "La Belle Aurore", scale: 1, caption: true },
  { id: "shadows", name: "Neat print", family: "Shadows Into Light", scale: 0.92, caption: true },
  { id: "caslon", name: "Typeset", family: "Libre Caslon Text", scale: 0.7, caption: true },
  { id: "abril", name: "Masthead", family: "Abril Fatface", scale: 0.86 },
  { id: "limelight", name: "Showtime", family: "Limelight", scale: 0.84 },
  { id: "anton", name: "Headline", family: "Anton", scale: 0.86 },
  { id: "shrikhand", name: "Seventies", family: "Shrikhand", scale: 0.82 },
  { id: "pacifico", name: "Surf shop", family: "Pacifico", scale: 0.78 },
  { id: "sacramento", name: "Signature", family: "Sacramento", scale: 1.1 },
  { id: "marker", name: "Felt tip", family: "Permanent Marker", scale: 0.78 },
  { id: "poppins", name: "Clean", family: "Poppins", scale: 0.74, weight: 500 },
  { id: "typewriter", name: "Typewriter", family: "Special Elite", scale: 0.8 },
];
export const CAPTION_FONTS = FONTS.filter((f) => f.caption);

const byId = new Map(FONTS.map((f) => [f.id, f]));
export const fontById = (id: FontId) => byId.get(id) ?? FONTS[0];
export const fontCss = (id: FontId, px: number) => {
  const f = fontById(id);
  return `${f.weight ?? 400} ${px * f.scale}px "${f.family}", "Segoe Print", cursive`;
};

const loaded = new Set<string>();
export async function loadFont(id: FontId) {
  if (loaded.has(id)) return;
  const f = fontById(id);
  try {
    await document.fonts.load(`${f.weight ?? 400} 40px "${f.family}"`, "Memories 26");
    loaded.add(id);
  } catch {
    /* the fallback font is used */
  }
}

export const INKS = [
  { name: "Ink", value: "#2f2a2b" },
  { name: "Sepia", value: "#6b4a33" },
  { name: "Blue pen", value: "#3b5170" },
  { name: "Rose", value: "#a65a5e" },
  { name: "Olive", value: "#66704a" },
  { name: "Pencil", value: "#7c7771" },
];
