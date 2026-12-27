import { fontCss } from "@/lib/print/fonts";
import { fibreTile, fillTile } from "@/lib/print/textures";
import { seeded } from "@/lib/utils";
import { heartPath, inkLine, labelText, luma, noShadow, paper, pen, shade, shadow, type Ctx, type Draw } from "./draw-kit";
import type { Decoration, DecorationGroup } from "./decorations";
import { tornEdge } from "./picture";

const SHEET = ["#fdfbf6", "#f7efdd", "#eec9c4", "#c9dae8", "#d5dec8", "#2a2422"];
const PEN = ["#d9718f", "#4a382c", "#4f6a86", "#a65a5e", "#c79a4b", "#fdfaf3"];

// ---------- torn paper ----------
/** A sheet of paper torn along the chosen edges, with the pale fibre a tear exposes. */
function torn(top: boolean, right: boolean, bottom: boolean, left: boolean, fill?: (c: Ctx, w: number, h: number, color: string) => void): Draw {
  return (c, w, h, color) => {
    const outline = (inset: number, seed: number, depth: number) => {
      const a = -w / 2, b = -h / 2, e = w / 2, f = h / 2;
      const [l, t, r, d] = [left ? a + inset : a, top ? b + inset : b, right ? e - inset : e, bottom ? f - inset : f];
      c.moveTo(l, t);
      if (top) tornEdge(c, l, t, r, t, seed, depth); else c.lineTo(r, t);
      if (right) tornEdge(c, r, t, r, d, seed + 1, depth); else c.lineTo(r, d);
      if (bottom) tornEdge(c, r, d, l, d, seed + 2, depth); else c.lineTo(l, d);
      if (left) tornEdge(c, l, d, l, t, seed + 3, depth); else c.lineTo(l, t);
      c.closePath();
    };
    const seed = Math.round(w + h * 3);
    c.save();
    c.beginPath();
    outline(0, seed + 50, 13);
    shadow(c, 9, 3, 0.34);
    c.fillStyle = luma(color) < 90 ? "#cfc7bd" : "#ffffff";
    c.fill();
    noShadow(c);
    c.clip();
    c.beginPath();
    outline(7, seed, 11);
    c.clip();
    c.fillStyle = color;
    c.fillRect(-w / 2, -h / 2, w, h);
    fill?.(c, w, h, color);
    c.translate(-w / 2, -h / 2);
    fillTile(c, fibreTile(), w, h, 520, 0.6);
    c.restore();
  };
}
const checks = (c: Ctx, w: number, h: number, s: number) => {
  c.fillStyle = "rgba(255,255,255,.5)";
  for (let x = -w / 2; x < w / 2; x += s * 2) c.fillRect(x, -h / 2, s, h);
  for (let y = -h / 2; y < h / 2; y += s * 2) c.fillRect(-w / 2, y, w, s);
};
const cloth = torn(true, true, true, true, (c, w, h) => checks(c, w, h, 17));
const graph = torn(true, true, true, true, (c, w, h) => {
  c.strokeStyle = "rgba(96,122,140,.35)";
  c.lineWidth = 1.2;
  c.beginPath();
  for (let x = -w / 2; x < w / 2; x += 26) { c.moveTo(x, -h / 2); c.lineTo(x, h / 2); }
  for (let y = -h / 2; y < h / 2; y += 26) { c.moveTo(-w / 2, y); c.lineTo(w / 2, y); }
  c.stroke();
});

// ---------- cute things ----------
const eyeBead: Draw = (c, w, h, color) => {
  const r = Math.min(w, h) / 2;
  c.save();
  shadow(c, 7, 4, 0.36);
  for (const [k, col] of [[1, color], [0.7, "#fbfaf5"], [0.45, shade(color, 0.55)], [0.24, "#17181f"]] as const) {
    c.fillStyle = col;
    c.beginPath(); c.ellipse(0, 0, r * k, r * k * 0.985, 0, 0, 7); c.fill();
    noShadow(c);
  }
  const g = c.createRadialGradient(-r * 0.35, -r * 0.45, 0, -r * 0.35, -r * 0.45, r * 0.75);
  g.addColorStop(0, "rgba(255,255,255,.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.restore();
};
function starShape(c: Ctx, w: number, h: number, deep = 0.5) {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? 0.5 * deep : 0.5; return [Math.cos(a) * q * w, Math.sin(a) * q * h + h * 0.03] as const; });
  p.forEach(([x, y], i) => { const n = p[(i + 1) % 10], b = p[(i + 9) % 10], t = i % 2 ? 0.5 : 0.76; if (!i) c.moveTo(x * t + b[0] * (1 - t), y * t + b[1] * (1 - t)); else c.lineTo(x * t + b[0] * (1 - t), y * t + b[1] * (1 - t)); c.quadraticCurveTo(x, y, x * t + n[0] * (1 - t), y * t + n[1] * (1 - t)); });
  c.closePath();
}
const denimStar: Draw = (c, w, h, color) => {
  c.save();
  c.beginPath();
  starShape(c, w, h, 0.56);
  shadow(c, 6, 3, 0.36);
  c.fillStyle = color;
  c.fill();
  noShadow(c);
  c.save();
  c.clip();
  // Twill weave
  c.lineWidth = 1;
  for (const [step, a] of [[4, "rgba(255,255,255,.2)"], [7, "rgba(20,30,50,.16)"]] as const) {
    c.strokeStyle = a;
    c.beginPath();
    for (let x = -w; x < w; x += step) { c.moveTo(x, -h / 2); c.lineTo(x + h * 0.7, h / 2); }
    c.stroke();
  }
  c.restore();
  inkLine(c, "rgba(255,246,224,.9)", w * 0.013);
  c.setLineDash([w * 0.035, w * 0.03]);
  c.beginPath();
  starShape(c, w * 0.84, h * 0.84, 0.56);
  c.stroke();
  c.restore();
};
const smileStar: Draw = (c, w, h, color) => {
  c.save();
  c.beginPath();
  starShape(c, w, h, 0.62);
  shadow(c, 6, 3, 0.3);
  c.fillStyle = color;
  c.fill();
  noShadow(c);
  c.fillStyle = shade(color, -0.22);
  c.globalAlpha = 0.5;
  for (const x of [-0.17, 0.17]) { c.beginPath(); c.ellipse(x * w, h * 0.09, w * 0.045, h * 0.028, 0, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  inkLine(c, "#5a4238", w * 0.018);
  c.beginPath();
  for (const x of [-0.11, 0.11]) { c.moveTo((x - 0.04) * w, h * 0.02); c.quadraticCurveTo(x * w, h * 0.055, (x + 0.04) * w, h * 0.02); }
  c.moveTo(-w * 0.045, h * 0.085); c.quadraticCurveTo(0, h * 0.14, w * 0.045, h * 0.085);
  c.stroke();
  c.restore();
};
const hydrangea: Draw = (c, w, h, color) => {
  const r = Math.min(w, h) / 2, rnd = seeded(9);
  c.save();
  shadow(c, 6, 3, 0.3);
  for (let i = 0; i < 4; i++) {
    c.save();
    c.rotate((i * Math.PI) / 2 + 0.2 + (rnd() - 0.5) * 0.16);
    const g = c.createRadialGradient(0, 0, r * 0.08, 0, -r * 0.5, r * 0.75);
    g.addColorStop(0, shade(color, -0.3)); g.addColorStop(0.45, color); g.addColorStop(1, shade(color, 0.32));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-r * 0.42, -r * 0.12, -r * 0.62, -r * 0.7, -r * 0.2, -r * 0.93);
    c.quadraticCurveTo(0, -r * 1.02, r * 0.18, -r * 0.94);
    c.bezierCurveTo(r * 0.62, -r * 0.7, r * 0.42, -r * 0.12, 0, 0);
    c.fill();
    noShadow(c);
    inkLine(c, shade(color, -0.32), r * 0.011);
    c.globalAlpha = 0.55;
    c.beginPath();
    for (const o of [-0.26, -0.12, 0, 0.13, 0.27]) { c.moveTo(0, -r * 0.1); c.quadraticCurveTo(o * r * 0.7, -r * 0.45, o * r * 1.15, -r * 0.82); }
    c.stroke();
    c.restore();
  }
  c.fillStyle = "#f3ead2";
  c.beginPath(); c.arc(0, 0, r * 0.075, 0, 7); c.fill();
  c.restore();
};
const cherries: Draw = (c, w, h, color) => {
  c.save();
  inkLine(c, "#6e7f4d", w * 0.03);
  c.beginPath();
  c.moveTo(w * 0.1, -h * 0.4); c.quadraticCurveTo(-w * 0.12, -h * 0.2, -w * 0.2, h * 0.08);
  c.moveTo(w * 0.1, -h * 0.4); c.quadraticCurveTo(w * 0.22, -h * 0.1, w * 0.2, h * 0.14);
  c.stroke();
  c.fillStyle = "#8fa063";
  c.beginPath(); c.moveTo(w * 0.1, -h * 0.4); c.bezierCurveTo(w * 0.2, -h * 0.54, w * 0.4, -h * 0.5, w * 0.46, -h * 0.34); c.bezierCurveTo(w * 0.34, -h * 0.26, w * 0.18, -h * 0.28, w * 0.1, -h * 0.4); c.fill();
  for (const [x, y, r] of [[-0.21, 0.24, 0.2], [0.2, 0.29, 0.19]] as const) {
    shadow(c, 5, 3, 0.32);
    const g = c.createRadialGradient((x - 0.07) * w, (y - 0.08) * h, 0, x * w, y * h, r * w);
    g.addColorStop(0, shade(color, 0.6)); g.addColorStop(0.3, color); g.addColorStop(1, shade(color, -0.35));
    c.fillStyle = g;
    c.beginPath(); c.arc(x * w, y * h, r * w, 0, 7); c.fill();
    noShadow(c);
  }
  c.restore();
};
const vinyl: Draw = (c, w, h, color) => {
  const r = Math.min(w, h) / 2;
  c.save();
  shadow(c, 8, 5, 0.4);
  c.fillStyle = "#1c1919";
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  noShadow(c);
  c.strokeStyle = "rgba(255,255,255,.09)";
  c.lineWidth = r * 0.008;
  for (let q = 0.42; q < 0.97; q += 0.035) { c.beginPath(); c.arc(0, 0, r * q, 0, 7); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,.1)";
  for (const a of [-0.9, 2.24]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.98, a, a + 0.42); c.fill(); }
  c.fillStyle = color;
  c.beginPath(); c.arc(0, 0, r * 0.35, 0, 7); c.fill();
  c.strokeStyle = "rgba(255,255,255,.6)";
  c.lineWidth = r * 0.012;
  c.beginPath(); c.arc(0, 0, r * 0.29, 0, 7); c.stroke();
  c.fillStyle = "#fbf7ee";
  c.beginPath(); c.arc(0, 0, r * 0.045, 0, 7); c.fill();
  c.restore();
};
const balloons: Draw = (c, w, h, color) => {
  c.save();
  const list = [[-0.24, -0.2, 0.2, shade(color, 0.28)], [0.22, -0.24, 0.21, color], [0, -0.06, 0.22, shade(color, 0.55)]] as const;
  inkLine(c, "rgba(90,66,48,.6)", w * 0.008);
  c.beginPath();
  for (const [x, y, r] of list) { c.moveTo(x * w, (y + r) * h); c.bezierCurveTo(x * w * 0.6, h * 0.25, w * 0.03, h * 0.3, 0, h * 0.49); }
  c.stroke();
  for (const [x, y, r, col] of list) {
    shadow(c, 5, 3, 0.22);
    const g = c.createRadialGradient((x - 0.06) * w, (y - 0.08) * h, 0, x * w, y * h, r * w * 1.25);
    g.addColorStop(0, "#fffaf4"); g.addColorStop(0.28, col); g.addColorStop(1, shade(color, -0.12));
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x * w, y * h, r * w, r * h * 0.98, 0, 0, 7); c.fill();
    noShadow(c);
    c.beginPath(); c.moveTo(x * w, (y + r * 0.94) * h); c.lineTo((x - 0.025) * w, (y + r * 1.09) * h); c.lineTo((x + 0.025) * w, (y + r * 1.09) * h); c.fill();
  }
  c.restore();
};
const cupcake: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 6, 3, 0.3);
  c.fillStyle = "#cfa77d";
  c.beginPath(); c.moveTo(-w * 0.3, h * 0.08); c.lineTo(w * 0.3, h * 0.08); c.lineTo(w * 0.22, h * 0.46); c.quadraticCurveTo(0, h * 0.5, -w * 0.22, h * 0.46); c.fill();
  noShadow(c);
  inkLine(c, "rgba(255,255,255,.5)", w * 0.016);
  c.beginPath();
  for (let i = -2; i <= 2; i++) { c.moveTo(i * w * 0.115, h * 0.12); c.lineTo(i * w * 0.085, h * 0.45); }
  c.stroke();
  for (const [y, rw, t] of [[0.04, 0.37, -0.06], [-0.1, 0.29, 0.06], [-0.22, 0.19, 0.16]] as const) { c.fillStyle = shade(color, t); c.beginPath(); c.ellipse(0, y * h, rw * w, h * 0.105, 0, 0, 7); c.fill(); }
  const rnd = seeded(3);
  for (let i = 0; i < 16; i++) { c.save(); c.translate((rnd() - 0.5) * w * 0.52, (-0.2 + rnd() * 0.26) * h); c.rotate(rnd() * 3); c.fillStyle = ["#fbf7ee", "#ebd9a0", "#b8ccd3", "#a65a5e"][i % 4]; c.fillRect(-w * 0.018, -w * 0.006, w * 0.036, w * 0.012); c.restore(); }
  c.fillStyle = "#fbf3dd";
  c.fillRect(-w * 0.018, -h * 0.42, w * 0.036, h * 0.14);
  c.fillStyle = "#eeb044";
  c.beginPath(); c.moveTo(0, -h * 0.5); c.quadraticCurveTo(w * 0.04, -h * 0.43, 0, -h * 0.415); c.quadraticCurveTo(-w * 0.04, -h * 0.43, 0, -h * 0.5); c.fill();
  c.restore();
};
const butterfly: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 6, 3, 0.28);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    const g = c.createLinearGradient(0, 0, w * 0.48, 0);
    g.addColorStop(0, shade(color, 0.45)); g.addColorStop(0.7, color); g.addColorStop(1, shade(color, -0.35));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(w * 0.015, -h * 0.04); c.bezierCurveTo(w * 0.1, -h * 0.4, w * 0.42, -h * 0.54, w * 0.48, -h * 0.36); c.bezierCurveTo(w * 0.52, -h * 0.12, w * 0.26, h * 0.06, w * 0.015, h * 0.04); c.fill();
    c.beginPath(); c.moveTo(w * 0.015, h * 0.02); c.bezierCurveTo(w * 0.2, h * 0.02, w * 0.42, h * 0.12, w * 0.36, h * 0.32); c.bezierCurveTo(w * 0.28, h * 0.5, w * 0.08, h * 0.32, w * 0.015, h * 0.1); c.fill();
    c.fillStyle = "rgba(255,255,255,.75)";
    for (const [x, y, r] of [[0.38, -0.33, 0.026], [0.31, -0.24, 0.02], [0.27, 0.24, 0.022]] as const) { c.beginPath(); c.arc(x * w, y * h, r * w, 0, 7); c.fill(); }
    c.restore();
  }
  noShadow(c);
  inkLine(c, "#3f312a", w * 0.026);
  c.beginPath(); c.moveTo(0, -h * 0.12); c.lineTo(0, h * 0.2); c.stroke();
  c.lineWidth = w * 0.01;
  c.beginPath(); c.moveTo(0, -h * 0.12); c.quadraticCurveTo(-w * 0.03, -h * 0.3, -w * 0.1, -h * 0.36); c.moveTo(0, -h * 0.12); c.quadraticCurveTo(w * 0.03, -h * 0.3, w * 0.1, -h * 0.36); c.stroke();
  c.restore();
};
const smiley: Draw = (c, w, h, color) => {
  const r = Math.min(w, h) / 2;
  c.save();
  shadow(c, 6, 3, 0.28);
  c.fillStyle = color;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos((i * Math.PI) / 4) * r * 0.66, Math.sin((i * Math.PI) / 4) * r * 0.66, r * 0.32, 0, 7); c.fill(); }
  noShadow(c);
  c.beginPath(); c.arc(0, 0, r * 0.72, 0, 7); c.fill();
  c.fillStyle = "#f0c659";
  c.beginPath(); c.arc(0, 0, r * 0.44, 0, 7); c.fill();
  c.fillStyle = "#4a382c";
  for (const x of [-0.14, 0.14]) { c.beginPath(); c.ellipse(x * r, -r * 0.08, r * 0.04, r * 0.07, 0, 0, 7); c.fill(); }
  inkLine(c, "#4a382c", r * 0.045);
  c.beginPath(); c.arc(0, r * 0.02, r * 0.23, 0.35, Math.PI - 0.35); c.stroke();
  c.restore();
};

// ---------- doodles ----------
const heartRain: Draw = (c, w, h, color) => {
  const rnd = seeded(17);
  inkLine(c, color, Math.max(2, w * 0.012));
  for (let i = 0; i < 9; i++) {
    c.save();
    c.translate((((i % 3) - 1) * 0.33 + (rnd() - 0.5) * 0.16) * w, ((Math.floor(i / 3) - 1) * 0.33 + (rnd() - 0.5) * 0.14) * h);
    c.rotate((rnd() - 0.5) * 0.8);
    const s = w * (0.12 + rnd() * 0.07);
    c.beginPath(); heartPath(c, s, s * 0.92);
    if (i % 2) { c.fillStyle = color; c.fill(); } else c.stroke();
    c.restore();
  }
};
const chevrons: Draw = (c, w, h, color) => {
  inkLine(c, color, h * 0.13);
  c.lineCap = "butt"; c.lineJoin = "miter";
  c.beginPath();
  for (let i = 0; i < 5; i++) { const x = -w * 0.44 + i * w * 0.19; c.moveTo(x, -h * 0.38); c.lineTo(x + h * 0.36, 0); c.lineTo(x, h * 0.38); }
  c.stroke();
};
const crown: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.04);
  c.beginPath();
  c.moveTo(-w * 0.42, h * 0.36); c.lineTo(-w * 0.46, -h * 0.22); c.lineTo(-w * 0.2, h * 0.06); c.lineTo(0, -h * 0.42); c.lineTo(w * 0.21, h * 0.05); c.lineTo(w * 0.46, -h * 0.24); c.lineTo(w * 0.42, h * 0.35); c.lineTo(-w * 0.43, h * 0.37);
  c.stroke();
};
const swirl: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.045);
  c.beginPath();
  for (let i = 0; i <= 80; i++) { const a = (i / 80) * 14, q = 0.03 + (i / 80) * 0.4; const x = Math.cos(a) * q * w, y = Math.sin(a) * q * h; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke();
};
const scribbleBox: Draw = (c, w, h, color) => {
  inkLine(c, color, Math.max(2, Math.min(w, h) * 0.018));
  c.beginPath();
  pen(c, w, h, [[-0.47, -0.44], [0, -0.47], [0.47, -0.45], [0.485, 0], [0.46, 0.45], [0, 0.475], [-0.47, 0.44], [-0.485, 0], [-0.455, -0.47], [0.2, -0.445]]);
  c.stroke();
};

// ---------- labels and magazine furniture ----------
const bubble = (side: -1 | 1): Draw => (c, w, h, color, text) => {
  const r = Math.min(h * 0.46, 56);
  c.save();
  shadow(c, 5, 2.4, 0.22);
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, r);
  c.fill();
  noShadow(c);
  c.beginPath();
  c.moveTo((side * w) / 2 - side * r * 0.9, h / 2 - 2);
  c.quadraticCurveTo((side * w) / 2 - side * r * 0.2, h / 2 - r * 0.1, (side * w) / 2 + side * r * 0.3, h / 2 + r * 0.12);
  c.quadraticCurveTo((side * w) / 2 - side * r * 0.06, h / 2 - r * 0.4, (side * w) / 2, h / 2 - r * 0.9);
  c.fill();
  c.restore();
  if (!text) return;
  c.save();
  c.fillStyle = luma(color) < 150 ? "#fffdf8" : "#2f2a2b";
  c.textAlign = "center"; c.textBaseline = "middle";
  let s = h * 0.44;
  do { c.font = fontCss("poppins", s); s *= 0.94; } while (c.measureText(text).width > w - r * 1.1 && s > 8);
  c.fillText(text, 0, h * 0.015);
  c.restore();
};
const burst: Draw = (c, w, h, color, text) => {
  c.save();
  c.beginPath();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, q = i % 2 ? 0.43 : 0.5; c.lineTo(Math.cos(a) * q * w, Math.sin(a) * q * h); }
  c.closePath();
  shadow(c, 6, 3, 0.3);
  c.fillStyle = color;
  c.fill();
  noShadow(c);
  c.restore();
  if (!text) return;
  c.save();
  c.fillStyle = luma(color) < 150 ? "#fffdf8" : "#2f2a2b";
  c.textAlign = "center"; c.textBaseline = "middle";
  const words = text.split(/\s+/), rows = words.length > 3 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : words;
  let s = (h * 0.5) / rows.length;
  do { c.font = fontCss("anton", s); s *= 0.95; } while (rows.some((t) => c.measureText(t).width > w * 0.66) && s > 6);
  rows.forEach((t, i) => c.fillText(t, 0, (i - (rows.length - 1) / 2) * s * 1.14));
  c.restore();
};
const barcode: Draw = (c, w, h, color, text) => {
  const rnd = seeded(77);
  c.save();
  c.fillStyle = "#fffdf8";
  c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = color;
  for (let x = -w * 0.43; x < w * 0.42;) { const t = w * (0.007 + Math.floor(rnd() * 3) * 0.007); c.fillRect(x, -h * 0.4, t, h * 0.6); x += t + w * (0.007 + Math.floor(rnd() * 3) * 0.006); }
  c.restore();
  labelText(c, text, w * 0.84, h * 0.25, "caslon", 0, h * 0.35);
};
/** Darkens part of a photo so pale lettering stays readable over it. */
const veil = (dir: -1 | 1): Draw => (c, w, h, color) => {
  const g = c.createLinearGradient(0, (-dir * h) / 2, 0, (dir * h) / 2);
  const n = parseInt(color.slice(1), 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
  g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.42, `rgba(${rgb},.4)`); g.addColorStop(1, `rgba(${rgb},.86)`);
  c.fillStyle = g;
  c.fillRect(-w / 2, -h / 2, w, h);
};
const wash: Draw = (c, w, h, color) => {
  c.save();
  c.globalAlpha = 0.5;
  c.fillStyle = color;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
};
const rule: Draw = (c, w, h, color) => { c.fillStyle = color; c.fillRect(-w / 2, -h / 2, w, h); };
const quote: Draw = (c, w, h, color) => {
  c.save();
  c.fillStyle = color;
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.font = fontCss("abril", h * 2);
  c.fillText("“", 0, h * 1.28);
  c.restore();
};
const polka: Draw = (c, w, h, color) => {
  c.fillStyle = color;
  c.beginPath();
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const px = (x / 5 - 0.5) * w * 0.9, py = (y / 5 - 0.5) * h * 0.9, r = Math.min(w, h) * 0.034 * (1.5 - (x + y) / 10); c.moveTo(px + r, py); c.arc(px, py, r, 0, 7); }
  c.fill();
};
const lined: Draw = (c, w, h, color) => {
  paper(c, w, h, color, () => c.rect(-w / 2, -h / 2, w, h));
  c.save();
  c.lineWidth = 1.5;
  c.strokeStyle = "rgba(100,128,150,.36)";
  c.beginPath();
  for (let y = -h / 2 + 96; y < h / 2 - 24; y += 54) { c.moveTo(-w / 2, y); c.lineTo(w / 2, y); }
  c.stroke();
  c.strokeStyle = "rgba(190,90,90,.42)";
  c.beginPath(); c.moveTo(-w / 2 + w * 0.12, -h / 2); c.lineTo(-w / 2 + w * 0.12, h / 2); c.stroke();
  c.restore();
};

const d = (kind: string, name: string, group: DecorationGroup, w: number, h: number, colors: string[], draw: Draw, label?: string): Decoration => ({ kind, name, group, w, h, colors, draw, label });
const first = (i: number, list: string[]) => [list[i], ...list.filter((_, n) => n !== i)];
const VEIL = ["#1a1413", "#2b2a4a", "#6d2f3f", "#f7f1e6"];
const CUTE = ["#e7a3b0", "#f3b9c4", "#b9a9cf", "#8aa9b8", "#e3b65c", "#c4574f"];

export const MAGAZINE_STICKERS: Decoration[] = [
  d("torn-scrap", "Torn scrap", "Torn paper", 420, 300, SHEET, torn(true, true, true, true)),
  d("torn-strip", "Torn strip", "Torn paper", 620, 150, SHEET, torn(true, false, true, false)),
  d("torn-top", "Sheet torn at the bottom", "Torn paper", 620, 340, SHEET, torn(false, false, true, false)),
  d("torn-base", "Sheet torn at the top", "Torn paper", 620, 340, SHEET, torn(true, false, false, false)),
  d("torn-side", "Sheet torn at the side", "Torn paper", 300, 480, SHEET, torn(false, true, false, false)),
  d("gingham", "Gingham cloth", "Torn paper", 420, 320, ["#86a3d3", "#dd9fae", "#a9ba90", "#e0c06f", "#b59ccb", "#c4675f"], cloth),
  d("graph", "Graph paper", "Torn paper", 420, 320, first(1, SHEET), graph),
  d("lined", "Lined sheet", "Torn paper", 520, 640, first(1, SHEET), lined),
  d("hydrangea", "Hydrangea petal", "Flowers", 180, 180, ["#d8558f", "#7f9ad0", "#b58fd0", "#eec1cf", "#e59a5f"], hydrangea),
  d("smiley", "Smiling daisy", "Flowers", 170, 170, ["#fbf7ee", "#f3b9c4", "#b8ccd3", "#cdbfd6", "#b9c4a7"], smiley),
  d("eye", "Blue eye charm", "Cute things", 150, 150, ["#1f3f9e", "#2f7f93", "#7a2f52"], eyeBead),
  d("denim-star", "Denim star", "Cute things", 200, 195, ["#5d7da6", "#34496b", "#a9bfd6", "#c98f9d"], denimStar),
  d("smile-star", "Smiling star", "Cute things", 190, 185, first(1, CUTE), smileStar),
  d("butterfly", "Butterfly", "Cute things", 210, 170, first(3, CUTE), butterfly),
  d("cherries", "Cherries", "Cute things", 170, 180, ["#c4423f", "#d9718f", "#7a2f52"], cherries),
  d("cupcake", "Cupcake", "Cute things", 170, 200, first(1, CUTE), cupcake),
  d("balloons", "Balloons", "Cute things", 240, 340, CUTE, balloons),
  d("vinyl", "Vinyl record", "Cute things", 260, 260, first(5, CUTE), vinyl),
  d("heart-rain", "Scattered hearts", "Hearts and stars", 260, 260, PEN, heartRain),
  d("chevrons", "Chevrons", "Doodles", 240, 70, PEN, chevrons),
  d("crown", "Crown", "Doodles", 170, 130, first(4, PEN), crown),
  d("swirl", "Swirl", "Doodles", 120, 120, PEN, swirl),
  d("scribble-box", "Hand-drawn box", "Doodles", 420, 300, first(1, PEN), scribbleBox),
  d("bubble-left", "Message received", "Labels", 420, 104, ["#ebe5dc", "#f3d3d6", "#ffffff", "#d5dec8"], bubble(-1), "are you home yet?"),
  d("bubble-right", "Message sent", "Labels", 420, 104, ["#5f8fd0", "#d9718f", "#6f8a63", "#2f2a2b"], bubble(1), "five minutes away"),
  d("burst", "Star badge", "Magazine", 220, 220, ["#d1574d", "#e3b65c", "#2f2a2b", "#d9718f", "#fdfbf6"], burst, "special edition"),
  d("barcode", "Barcode", "Magazine", 230, 140, ["#241f1e", "#4f6a86", "#96493f"], barcode, "one of one"),
  d("quote", "Quote mark", "Magazine", 130, 110, first(1, PEN), quote),
  d("veil-top", "Shade from the top", "Magazine", 1200, 640, VEIL, veil(-1)),
  d("veil-base", "Shade from the bottom", "Magazine", 1200, 760, VEIL, veil(1)),
  d("wash", "Colour wash", "Magazine", 1200, 1697, VEIL, wash),
  d("rule", "Line", "Magazine", 600, 4, first(1, PEN), rule),
  d("polka", "Dot pattern", "Magazine", 260, 260, PEN, polka),
];
