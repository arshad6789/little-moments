import { fontCss } from "@/lib/print/fonts";
import { fibreTile, fillTile } from "@/lib/print/textures";
import type { FontId } from "@/lib/types";
import { ctx2d, hash, makeCanvas, seeded } from "@/lib/utils";
import { inkLine, luma, noShadow, shade, shadow, type Ctx } from "./draw-kit";
import type { TextEffect, TextEl } from "./types";

export const EFFECTS: { id: TextEffect; name: string }[] = [
  { id: "none", name: "Plain" }, { id: "brush", name: "On paint" }, { id: "strip", name: "Paper strips" }, { id: "sticker", name: "Sticker" },
  { id: "neon", name: "Neon" }, { id: "outline", name: "Outline" }, { id: "ransom", name: "Cut letters" },
];

const RANSOM_FONTS: FontId[] = ["abril", "anton", "typewriter", "caslon", "poppins", "limelight"];
const SCRAPS = ["#efc4bc", "#f2dd9c", "#2f2a2b", "#b8463f", "#fbf7ee", "#c4d6df", "#d9c197", "#fbf7ee"];
export const effectFonts = (e?: TextEffect): FontId[] => (e === "ransom" ? RANSOM_FONTS : []);

const LEADING: Record<TextEffect, number> = { none: 1.12, brush: 1.36, strip: 1.42, sticker: 1.2, neon: 1.2, outline: 1.12, ransom: 1.3 };

let pad: Ctx | null = null;
/** Cut letters get a scrap each, so they advance by scrap width rather than glyph width. */
const scrap = (ch: string, size: number) => size * (ch === " " ? 0.42 : /[il.,'!|’]/i.test(ch) ? 0.6 : /[mw@&]/i.test(ch) ? 1.08 : 0.86);

export function textLayout(el: TextEl) {
  pad ??= ctx2d(makeCanvas(1, 1));
  const c = pad;
  c.font = fontCss(el.font, el.size);
  const effect = el.effect ?? "none";
  const width = effect === "ransom" ? (s: string) => [...s].reduce((n, ch) => n + scrap(ch, el.size), 0) : (s: string) => c.measureText(s).width;
  const lines: string[] = [];
  for (const para of (el.text || " ").split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && width(next) > el.w) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return { lines, width, step: el.size * LEADING[effect] * (el.leading ?? 1) };
}
export function textHeight(el: TextEl) {
  const { lines, step } = textLayout(el);
  return lines.length * step;
}

/** White behind dark ink, near-black behind light ink. */
const under = (ink: string) => (luma(ink) < 200 ? "#fffdf8" : "#2a2422");

/** Draws a text element centred on the origin. */
export function drawText(c: Ctx, el: TextEl) {
  const { lines, width, step } = textLayout(el);
  const h = lines.length * step, size = el.size, effect = el.effect ?? "none";
  const x = el.align === "left" ? -el.w / 2 : el.align === "right" ? el.w / 2 : 0;
  const rows = lines.map((t, i) => {
    const w = width(t);
    return { t, w, y: -h / 2 + (i + 0.5) * step, left: el.align === "left" ? x : el.align === "right" ? x - w : -w / 2 };
  });
  c.save();
  c.font = fontCss(el.font, size);
  c.fillStyle = el.color;
  c.textAlign = el.align;
  c.textBaseline = "middle";
  const write = () => rows.forEach((r) => c.fillText(r.t, x, r.y));
  const trace = () => rows.forEach((r) => c.strokeText(r.t, x, r.y));

  if (effect === "ransom") {
    c.textAlign = "center";
    const rnd = seeded(hash(el.text) || 1);
    let last = -1;
    for (const r of rows) {
      let at = r.left;
      for (const ch of r.t) {
        const adv = scrap(ch, size), mid = at + adv / 2;
        at += adv;
        if (ch === " ") continue;
        let pick = Math.floor(rnd() * SCRAPS.length);
        if (pick === last) pick = (pick + 1) % SCRAPS.length;
        last = pick;
        const bg = SCRAPS[pick], hw = adv * 0.47, hh = size * (0.5 + rnd() * 0.08), j = () => (rnd() - 0.5) * size * 0.07;
        c.save();
        c.translate(mid, r.y + (rnd() - 0.5) * size * 0.08);
        c.rotate((rnd() - 0.5) * 0.2);
        c.beginPath();
        c.moveTo(-hw + j(), -hh + j()); c.lineTo(hw + j(), -hh + j()); c.lineTo(hw + j(), hh + j()); c.lineTo(-hw + j(), hh + j());
        c.closePath();
        shadow(c, 3, 1.6, 0.34);
        c.fillStyle = bg;
        c.fill();
        noShadow(c);
        c.font = fontCss(RANSOM_FONTS[Math.floor(rnd() * RANSOM_FONTS.length)], size * 0.98);
        c.fillStyle = luma(bg) < 130 ? "#fbf7ee" : rnd() > 0.78 ? "#a83a34" : "#241f1e";
        c.fillText(rnd() > 0.5 ? ch.toUpperCase() : ch, 0, size * 0.04);
        c.restore();
      }
    }
    c.restore();
    return;
  }

  if (effect === "brush") {
    const rnd = seeded(hash(el.text) || 1);
    inkLine(c, under(el.color), step * 0.42);
    for (const r of rows) {
      if (!r.t.trim()) continue;
      for (const o of [-0.3, 0.02, 0.32]) {
        const a = r.left - size * (0.25 + rnd() * 0.5), b = r.left + r.w + size * (0.25 + rnd() * 0.5), y = r.y + o * step;
        c.beginPath();
        c.moveTo(a, y);
        c.bezierCurveTo(a + (b - a) * 0.3, y - rnd() * size * 0.12, a + (b - a) * 0.7, y + rnd() * size * 0.12, b, y + (rnd() - 0.5) * size * 0.1);
        c.stroke();
      }
    }
  } else if (effect === "strip") {
    const rnd = seeded(hash(el.text) || 1), paper = under(el.color);
    for (const r of rows) {
      if (!r.t.trim()) continue;
      const px = size * 0.3, py = step * 0.44, j = () => (rnd() - 0.5) * size * 0.08;
      c.save();
      c.beginPath();
      c.moveTo(r.left - px + j(), r.y - py + j()); c.lineTo(r.left + r.w + px + j(), r.y - py + j());
      c.lineTo(r.left + r.w + px + j(), r.y + py + j()); c.lineTo(r.left - px + j(), r.y + py + j());
      c.closePath();
      shadow(c, 5, 2.4, 0.28);
      c.fillStyle = paper;
      c.fill();
      noShadow(c);
      c.clip();
      c.translate(r.left - px, r.y - py);
      fillTile(c, fibreTile(), r.w + px * 2, py * 2, 300, 0.4);
      c.restore();
    }
  } else if (effect === "sticker") {
    c.save();
    shadow(c, 6, 3, 0.34);
    inkLine(c, under(el.color), size * 0.24);
    trace();
    c.restore();
  } else if (effect === "neon") {
    c.save();
    const m = c.getTransform(), k = Math.hypot(m.a, m.b);
    c.shadowColor = el.color;
    inkLine(c, el.color, size * 0.05);
    for (const b of [0.55, 0.28, 0.12]) { c.shadowBlur = size * b * k; trace(); }
    noShadow(c);
    c.fillStyle = shade(el.color, 0.82);
    write();
    c.restore();
    c.restore();
    return;
  } else if (effect === "outline") {
    inkLine(c, el.color, Math.max(1.5, size * 0.024));
    trace();
    c.restore();
    return;
  }
  write();
  c.restore();
}
