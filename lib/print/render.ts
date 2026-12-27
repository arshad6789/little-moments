import type { CaptionSettings, FrameColor, PrintSettings } from "@/lib/types";
import { printLayout, type PrintLayout } from "./formats";
import { fontCss } from "./fonts";
import { fibreTile, fillTile, grainTile } from "./textures";

/** Room around the card, in millimetres, for its shadow. */
export const SHADOW_PAD = 9;

export const FRAME_COLORS: Record<FrameColor, { name: string; base: string; shade: string }> = {
  white: { name: "White", base: "#fbfaf6", shade: "150,138,122" },
  cream: { name: "Cream", base: "#f7efdd", shade: "158,132,96" },
  ivory: { name: "Vintage ivory", base: "#ecdfc3", shade: "140,108,66" },
};

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, r));
}

/** Two stacked shadows: a tight contact line and a soft one from a lamp at the upper left. */
export function drawShadow(ctx: CanvasRenderingContext2D, l: PrintLayout, radius: number, strength: number, k: number) {
  if (strength <= 0) return;
  const s = strength / 100;
  const m = ctx.getTransform();
  ctx.save();
  ctx.fillStyle = "#cbbfae";
  const cast = (blur: number, dx: number, dy: number, alpha: number, inset: number) => {
    // Canvas shadow offsets ignore the current transform, so apply it by hand.
    ctx.shadowColor = `rgba(62,42,24,${alpha})`;
    ctx.shadowBlur = blur * k;
    ctx.shadowOffsetX = dx * m.a + dy * m.c;
    ctx.shadowOffsetY = dx * m.b + dy * m.d;
    rounded(ctx, inset, inset, l.w - inset * 2, l.h - inset * 2, radius);
    ctx.fill();
  };
  cast(9, 1.2, 3.2, 0.5 * s, 1.4);
  cast(1.6, 0.25, 0.6, 0.55 * s, 0.2);
  ctx.restore();
}

/**
 * Draws one finished print with its card's top-left corner at the origin.
 * The context must already be scaled so that one unit is one millimetre.
 */
export function drawPrint(ctx: CanvasRenderingContext2D, photo: CanvasImageSource | null, s: PrintSettings) {
  const l = printLayout(s.format, s.frame);
  const { w, h, px, py, pw, ph } = l;
  const col = FRAME_COLORS[s.frame.color];
  const r = s.frame.radius;

  // Card stock
  ctx.save();
  rounded(ctx, 0, 0, w, h, r);
  ctx.fillStyle = col.base;
  ctx.fill();
  ctx.clip();
  let g = ctx.createLinearGradient(0, 0, w * 0.7, h);
  g.addColorStop(0, "rgba(255,255,255,.55)");
  g.addColorStop(0.45, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(${col.shade},.17)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  fillTile(ctx, fibreTile(), w, h, 26, (s.frame.texture / 100) * 1);
  fillTile(ctx, grainTile(), w, h, 20, (s.frame.grain / 100) * 1);

  // Card thickness: a lit edge at the top left, a shaded one at the bottom right.
  ctx.lineWidth = 0.55;
  g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "rgba(255,255,255,.95)");
  g.addColorStop(0.45, "rgba(255,255,255,.2)");
  g.addColorStop(0.55, `rgba(${col.shade},.12)`);
  g.addColorStop(1, `rgba(${col.shade},.6)`);
  ctx.strokeStyle = g;
  rounded(ctx, 0, 0, w, h, r);
  ctx.stroke();
  ctx.restore();

  // Picture area
  ctx.save();
  rounded(ctx, px, py, pw, ph, 0.45);
  ctx.clip();
  if (photo) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, px, py, pw, ph);
  } else {
    g = ctx.createLinearGradient(px, py, px + pw, py + ph);
    g.addColorStop(0, "#b9b7a8");
    g.addColorStop(1, "#9c9c90");
    ctx.fillStyle = g;
    ctx.fillRect(px, py, pw, ph);
  }
  if (photo && s.caption.dateOn && s.caption.dateStyle === "stamp") drawDateStamp(ctx, s.caption.date, l);

  // The image sits slightly below the card, under a glossy window.
  g = ctx.createLinearGradient(px, py, px + pw, py + ph);
  g.addColorStop(0, "rgba(255,255,255,.13)");
  g.addColorStop(0.3, "rgba(255,255,255,.05)");
  g.addColorStop(0.31, "rgba(255,255,255,0)");
  g.addColorStop(0.78, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(255,255,255,.07)");
  ctx.fillStyle = g;
  ctx.fillRect(px, py, pw, ph);
  const inner = (x0: number, y0: number, x1: number, y1: number, a: number) => {
    const e = ctx.createLinearGradient(x0, y0, x1, y1);
    e.addColorStop(0, `rgba(38,26,16,${a})`);
    e.addColorStop(1, "rgba(38,26,16,0)");
    ctx.fillStyle = e;
    ctx.fillRect(px, py, pw, ph);
  };
  inner(px, py, px, py + 1.1, 0.34);
  inner(px, py, px + 0.8, py, 0.24);
  inner(px, py + ph, px, py + ph - 0.5, 0.14);
  inner(px + pw, py, px + pw - 0.5, py, 0.12);
  ctx.restore();

  // Embossed lip around the window
  ctx.lineWidth = 0.16;
  ctx.strokeStyle = `rgba(${col.shade},.55)`;
  rounded(ctx, px, py, pw, ph, 0.45);
  ctx.stroke();
  ctx.lineWidth = 0.3;
  g = ctx.createLinearGradient(px, py, px + pw, py + ph);
  g.addColorStop(0, `rgba(${col.shade},.18)`);
  g.addColorStop(0.5, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(255,255,255,.95)");
  ctx.strokeStyle = g;
  rounded(ctx, px - 0.24, py - 0.24, pw + 0.48, ph + 0.48, 0.6);
  ctx.stroke();

  drawCaption(ctx, s.caption, l);
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  const month = new Date(2000, m - 1, 1).toLocaleString("en-GB", { month: "long" });
  return `${d} ${month} ’${String(y).slice(2)}`;
}

export function wrapText(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > max) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** Text is laid out at 10x scale: some browsers refuse to rasterise fonts of only a few units. */
const Z = 10;

function drawCaption(ctx: CanvasRenderingContext2D, c: CaptionSettings, l: PrintLayout) {
  const written = c.dateOn && c.dateStyle === "written" ? formatDate(c.date) : "";
  const text = c.text.trim();
  if (!text && !written) return;
  const top = l.py + l.ph, room = l.h - top;
  if (room < 3) return;
  const max = l.pw * 0.97 * Z;
  const avail = room * 0.74 * Z;

  ctx.save();
  ctx.scale(1 / Z, 1 / Z);
  ctx.fillStyle = c.color;
  ctx.textBaseline = "middle";
  ctx.textAlign = c.align;

  // Shrink until everything fits; long captions may take two lines.
  let size = 5.6 * (c.size / 100) * Z * Math.min(1.3, Math.max(1, room / 17));
  let lines: { t: string; s: number }[] = [];
  for (let i = 0; i < 40; i++) {
    ctx.font = fontCss(c.font, size);
    const body = text ? wrapText(ctx, text, max) : [];
    const ds = text ? size * 0.68 : size;
    lines = [...body.map((t) => ({ t, s: size })), ...(written ? [{ t: written, s: ds }] : [])];
    const tall = lines.reduce((n, x) => n + x.s, 0) > avail;
    const wide = body.some((t) => ctx.measureText(t).width > max);
    if (!tall && !wide) break;
    size *= 0.93;
  }
  const total = lines.reduce((n, x) => n + x.s, 0);
  const x = (c.align === "left" ? l.px + 0.4 : c.align === "right" ? l.px + l.pw - 0.4 : l.px + l.pw / 2) * Z;
  let y = (top + room * 0.47) * Z - total / 2;
  // Nobody writes perfectly level.
  ctx.translate(x, (top + room / 2) * Z);
  ctx.rotate(-0.012);
  ctx.translate(-x, -(top + room / 2) * Z);
  ctx.globalAlpha = 0.9;
  for (const line of lines) {
    ctx.font = fontCss(c.font, line.s);
    ctx.fillText(line.t, x, y + line.s / 2);
    y += line.s;
  }
  ctx.restore();
}

const SEGMENTS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
  "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
};

/** The glowing seven-segment date that old compact cameras burned into the corner. */
function drawDateStamp(ctx: CanvasRenderingContext2D, iso: string, l: PrintLayout) {
  const [y, m, d] = iso.split("-");
  if (!d) return;
  const str = `'${y.slice(2)} ${Number(m)} ${Number(d)}`;
  const H = l.ph * 0.042, W = H * 0.52, gap = H * 0.24;
  const adv = (ch: string) => (ch === " " ? W * 0.7 : ch === "'" ? W * 0.45 : W) + gap;
  const width = [...str].reduce((n, ch) => n + adv(ch), 0);
  let x = l.px + l.pw * 0.94 - width;
  const top = l.py + l.ph * 0.9;
  ctx.save();
  ctx.lineCap = "round";
  const path = new Path2D();
  const line = (a: number, b: number, c: number, e: number) => {
    path.moveTo(a, b);
    path.lineTo(c, e);
  };
  for (const ch of str) {
    if (ch === "'") line(x + W * 0.2, top, x + W * 0.1, top + H * 0.22);
    const seg = SEGMENTS[ch] ?? "";
    const i = H * 0.07, mid = top + H / 2, b = top + H, r = x + W;
    if (seg.includes("a")) line(x + i, top, r - i, top);
    if (seg.includes("b")) line(r, top + i, r, mid - i);
    if (seg.includes("c")) line(r, mid + i, r, b - i);
    if (seg.includes("d")) line(x + i, b, r - i, b);
    if (seg.includes("e")) line(x, mid + i, x, b - i);
    if (seg.includes("f")) line(x, top + i, x, mid - i);
    if (seg.includes("g")) line(x + i, mid, r - i, mid);
    x += adv(ch);
  }
  ctx.strokeStyle = "rgba(255,92,26,.28)";
  ctx.lineWidth = H * 0.3;
  ctx.stroke(path);
  ctx.strokeStyle = "rgba(255,150,62,.95)";
  ctx.lineWidth = H * 0.115;
  ctx.stroke(path);
  ctx.restore();
}
