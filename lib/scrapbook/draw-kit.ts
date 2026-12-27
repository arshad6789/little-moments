import { fontCss } from "@/lib/print/fonts";
import { fibreTile, fillTile } from "@/lib/print/textures";

/** Drawing helpers shared by stickers, picture frames and lettering. */
export type Ctx = CanvasRenderingContext2D;
/** Draws inside a w x h box centred on the origin. */
export type Draw = (c: Ctx, w: number, h: number, color: string, text?: string) => void;

/** Mixes a hex colour toward black (negative) or white (positive). */
export function shade(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const to = t < 0 ? 0 : 255, k = Math.abs(t);
  return `rgb(${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * (1 - k) + to * k)).join(",")})`;
}

export function shadow(c: Ctx, blur: number, dy: number, a = 0.28) {
  const m = c.getTransform();
  c.shadowColor = `rgba(62,42,24,${a})`;
  c.shadowBlur = blur * Math.hypot(m.a, m.b);
  c.shadowOffsetX = dy * (0.4 * m.a + m.c);
  c.shadowOffsetY = dy * (0.4 * m.b + m.d);
}
export const noShadow = (c: Ctx) => { c.shadowColor = "transparent"; };

/** A smooth pen line through points given as fractions of the box. */
export function pen(c: Ctx, w: number, h: number, pts: [number, number][], close = false) {
  const p = pts.map(([x, y]) => [x * w, y * h]);
  const n = p.length;
  const at = (i: number) => (close ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]);
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2);
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
}
export function inkLine(c: Ctx, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
}

export function heartPath(c: Ctx, w: number, h: number) {
  c.moveTo(0, h * 0.46);
  c.bezierCurveTo(-w * 0.2, h * 0.28, -w * 0.52, h * 0.06, -w * 0.48, -h * 0.2);
  c.bezierCurveTo(-w * 0.44, -h * 0.5, -w * 0.08, -h * 0.5, 0.01 * w, -h * 0.2);
  c.bezierCurveTo(w * 0.1, -h * 0.5, w * 0.46, -h * 0.48, w * 0.48, -h * 0.18);
  c.bezierCurveTo(w * 0.5, h * 0.06, w * 0.2, h * 0.26, 0, h * 0.46);
}
export function paper(c: Ctx, w: number, h: number, color: string, path: () => void) {
  c.save();
  c.beginPath();
  path();
  shadow(c, 6, 3, 0.26);
  c.fillStyle = color;
  c.fill();
  noShadow(c);
  c.clip();
  c.translate(-w / 2, -h / 2);
  fillTile(c, fibreTile(), w, h, 300, 0.75);
  c.restore();
}
export function labelText(c: Ctx, text: string | undefined, max: number, size: number, font: "caveat" | "caslon" = "caveat", dx = 0, dy = 0) {
  if (!text) return;
  c.save();
  c.fillStyle = "#4a382c";
  c.textAlign = "center";
  c.textBaseline = "middle";
  let s = size;
  for (let i = 0; i < 30; i++) {
    c.font = fontCss(font, s);
    if (c.measureText(text).width <= max) break;
    s *= 0.92;
  }
  c.fillText(text, dx, dy);
  c.restore();
}

/** Roughly how light a hex colour is, 0 to 255. */
export const luma = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
};
