import { fibreTile, fillTile, grainTile } from "@/lib/print/textures";
import { seeded } from "@/lib/utils";
import { heartPath, luma, shade } from "./draw-kit";
import type { BackgroundId } from "./types";

export const BACKGROUNDS: { id: BackgroundId; name: string; base: string }[] = [
  { id: "cream", name: "Cream paper", base: "#f6eedd" },
  { id: "beige", name: "Beige paper", base: "#e8dac2" },
  { id: "vintage", name: "Vintage paper", base: "#e6d2ab" },
  { id: "kraft", name: "Kraft paper", base: "#c9a981" },
  { id: "grid", name: "Grid paper", base: "#f8f3e8" },
  { id: "dotted", name: "Dotted paper", base: "#f8f3e8" },
  { id: "white", name: "Plain white", base: "#fefdfb" },
  { id: "blush", name: "Blush", base: "#f1dbd5" },
  { id: "sage", name: "Sage", base: "#d9e0cd" },
  { id: "sky", name: "Powder blue", base: "#d6e2e6" },
  { id: "butter", name: "Butter", base: "#f5e8bf" },
  { id: "lilac", name: "Lilac", base: "#e2dbe8" },
];

/** Bolder papers for book pages. Any of them can be recoloured. */
export const BOOK_BACKGROUNDS: { id: BackgroundId; name: string; base: string }[] = [
  { id: "plain", name: "Solid colour", base: "#e6b8b4" },
  { id: "gingham", name: "Gingham", base: "#8fabd8" },
  { id: "checker", name: "Checkerboard", base: "#e8a9b5" },
  { id: "stripes", name: "Stripes", base: "#e9cfc6" },
  { id: "hearts", name: "Hearts", base: "#f0c6c8" },
  { id: "glitter", name: "Glitter", base: "#ecc9cf" },
  { id: "denim", name: "Denim", base: "#5f7da3" },
  { id: "watercolour", name: "Watercolour", base: "#a9c1dc" },
  { id: "newsprint", name: "Newsprint", base: "#ece5d6" },
  { id: "night", name: "Night sky", base: "#232238" },
];
export const TINTS = ["#e6b8b4", "#f3d9d3", "#8fabd8", "#cfe0ee", "#a9ba90", "#e3e6d3", "#ebd08a", "#cdbfd6", "#c4574f", "#2f2a2b", "#f7f1e6", "#ffffff"];
const paperBase = (id: BackgroundId) => ([...BACKGROUNDS, ...BOOK_BACKGROUNDS].find((x) => x.id === id) ?? BACKGROUNDS[0]).base;

export function drawBackground(ctx: CanvasRenderingContext2D, id: BackgroundId, w: number, h: number, tint?: string) {
  ctx.fillStyle = tint ?? paperBase(id);
  ctx.fillRect(0, 0, w, h);
  if (BOOK_BACKGROUNDS.some((b) => b.id === id)) return drawPattern(ctx, id, w, h, tint ?? paperBase(id));
  if (id === "white") {
    fillTile(ctx, fibreTile(), w, h, 700, 0.22);
    return;
  }
  fillTile(ctx, fibreTile(), w, h, 900, id === "kraft" || id === "vintage" ? 1 : 0.42);
  fillTile(ctx, grainTile(), w, h, 420, id === "kraft" ? 0.9 : 0.5);

  if (id === "grid") {
    const s = 40, ox = (w % s) / 2, oy = (h % s) / 2;
    ctx.strokeStyle = "rgba(122,140,150,.3)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let x = ox; x <= w; x += s) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = oy; y <= h; y += s) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  }
  if (id === "dotted") {
    const s = 40;
    ctx.fillStyle = "rgba(125,102,85,.42)";
    ctx.beginPath();
    for (let y = (h % s) / 2; y <= h; y += s) for (let x = (w % s) / 2; x <= w; x += s) {
      ctx.moveTo(x + 2.6, y);
      ctx.arc(x, y, 2.6, 0, 7);
    }
    ctx.fill();
  }
  if (id === "vintage") {
    const rnd = seeded(12);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 240;
      const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
      g.addColorStop(0, `rgba(140,96,44,${0.03 + rnd() * 0.06})`);
      g.addColorStop(1, "rgba(140,96,44,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.fillStyle = "rgba(112,74,34,.34)";
    for (let i = 0; i < 90; i++) {
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 0.8 + rnd() * rnd() * 4, 0, 7);
      ctx.fill();
    }
    const edge = (x0: number, y0: number, x1: number, y1: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(116,74,30,.38)");
      g.addColorStop(0.35, "rgba(116,74,30,.1)");
      g.addColorStop(1, "rgba(116,74,30,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    };
    edge(0, 0, 150, 0); edge(w, 0, w - 150, 0); edge(0, 0, 0, 150); edge(0, h, 0, h - 150);
  } else if (id !== "grid" && id !== "dotted") {
    const g = ctx.createRadialGradient(w * 0.4, h * 0.35, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    g.addColorStop(0, "rgba(255,255,255,.18)");
    g.addColorStop(1, "rgba(90,62,34,.1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawPattern(ctx: CanvasRenderingContext2D, id: BackgroundId, w: number, h: number, base: string) {
  const rnd = seeded(33);
  const light = luma(base) > 120;
  ctx.save();
  if (id === "gingham") {
    const s = 38;
    ctx.fillStyle = "rgba(255,255,255,.52)";
    for (let x = 0; x < w; x += s * 2) ctx.fillRect(x, 0, s, h);
    for (let y = 0; y < h; y += s * 2) ctx.fillRect(0, y, w, s);
  } else if (id === "checker") {
    const s = w / 10;
    ctx.fillStyle = "rgba(255,255,255,.55)";
    for (let y = 0; y * s < h; y++) for (let x = y % 2; x < 10; x += 2) ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5);
  } else if (id === "stripes") {
    ctx.fillStyle = "rgba(255,255,255,.5)";
    for (let x = 0; x < w; x += 80) ctx.fillRect(x, 0, 40, h);
  } else if (id === "hearts") {
    ctx.fillStyle = light ? "rgba(255,255,255,.62)" : "rgba(255,255,255,.2)";
    for (let y = 0, r = 0; y < h + 60; y += 78, r++) for (let x = (r % 2) * 52; x < w + 60; x += 104) {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      heartPath(ctx, 38, 35);
      ctx.fill();
      ctx.restore();
    }
  } else if (id === "glitter") {
    for (let i = 0; i < 5200; i++) {
      const s = 1 + rnd() * 3.4;
      ctx.fillStyle = rnd() > 0.42 ? `rgba(255,255,255,${0.2 + rnd() * 0.6})` : shade(base, -0.1 - rnd() * 0.16);
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
  } else if (id === "denim") {
    ctx.lineWidth = 1.3;
    for (const [step, a, off] of [[5, "rgba(255,255,255,.17)", 0], [9, "rgba(16,26,48,.16)", 3]] as const) {
      ctx.strokeStyle = a;
      ctx.beginPath();
      for (let x = -h * 0.55 + off; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x + h * 0.55, h); }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(246,214,150,.85)";
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 11]);
    for (const m of [36, 50]) ctx.strokeRect(m, m, w - m * 2, h - m * 2);
    ctx.setLineDash([]);
  } else if (id === "watercolour") {
    for (let i = 0; i < 44; i++) {
      const x = rnd() * w, y = rnd() * h, r = 130 + rnd() * 380;
      const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
      const c = rnd() > 0.45 ? "255,255,255" : shade(base, -0.24).slice(4, -1);
      const a = 0.1 + rnd() * 0.18;
      g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.82, `rgba(${c},${a * 0.8})`); g.addColorStop(0.93, `rgba(${c},${a * 1.35})`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, 7);
      ctx.fill();
    }
  } else if (id === "newsprint") {
    ctx.fillStyle = light ? "rgba(70,60,50,.13)" : "rgba(255,255,255,.12)";
    const col = (w - 60 * 2 - 40 * 2) / 3;
    for (let c = 0; c < 3; c++) for (let y = 60; y < h - 60; y += 19) {
      if (Math.floor(y / 19) % 11 === 0) continue;
      let x = 60 + c * (col + 40);
      const end = x + col * (Math.floor(y / 19) % 11 === 10 ? 0.55 : 1);
      while (x < end - 14) { const l = Math.min(16 + rnd() * 52, end - x); ctx.fillRect(x, y, l, 7); x += l + 8; }
    }
  } else if (id === "night") {
    const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
    g.addColorStop(0, "rgba(120,96,170,.28)"); g.addColorStop(0.6, "rgba(40,40,80,0)"); g.addColorStop(1, "rgba(226,140,120,.2)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,246,222,${0.25 + rnd() * 0.7})`;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 0.8 + rnd() * rnd() * 3.4, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
  if (id !== "glitter") {
    fillTile(ctx, fibreTile(), w, h, 900, light ? 0.35 : 0.1);
    fillTile(ctx, grainTile(), w, h, 420, light ? 0.4 : 0.22);
  }
}
