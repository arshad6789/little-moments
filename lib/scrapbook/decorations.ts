import { fontCss } from "@/lib/print/fonts";
import { fibreTile, fillTile } from "@/lib/print/textures";
import { seeded } from "@/lib/utils";
import { heartPath, inkLine, labelText, noShadow, paper, pen, shade, shadow, type Ctx, type Draw } from "./draw-kit";
import { MAGAZINE_STICKERS } from "./stickers-magazine";


export interface Decoration {
  kind: string;
  name: string;
  group: DecorationGroup;
  w: number;
  h: number;
  colors: string[];
  draw: Draw;
  label?: string;
}
export const DECORATION_GROUPS = ["Torn paper", "Washi tape", "Flowers", "Hearts and stars", "Cute things", "Doodles", "Clips and pins", "Labels", "Magazine"] as const;
export type DecorationGroup = (typeof DECORATION_GROUPS)[number];

const TAPE = ["#e7c4bc", "#b9c4a7", "#b8ccd3", "#ebd9a0", "#cdbfd6", "#c9b08c"];
const PETAL = ["#fbf7ee", "#e9b9b3", "#ecc98a", "#b9a9cf", "#9fb8c9", "#d98f86"];
const PEN = ["#4a382c", "#a65a5e", "#66704a", "#4f6a86", "#c79a4b", "#fdfaf3"];
const SOFT = ["#d98f86", "#e7c4bc", "#c79a4b", "#8fa37a", "#8aa9b8", "#b9a9cf"];
const PAPER = ["#f7efdd", "#ffffff", "#e9cfc6", "#d5dec8", "#cfdde2", "#c9a981"];

// ---------- washi tape ----------
function tape(pattern: (c: Ctx, w: number, h: number, color: string) => void): Draw {
  return (c, w, h, color) => {
    const rnd = seeded(Math.round(w) * 7 + 3);
    const teeth = 7, t = h * 0.07;
    c.save();
    c.beginPath();
    c.moveTo(-w / 2, -h / 2);
    c.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= teeth; i++) c.lineTo(w / 2 - (i % 2 ? t + rnd() * t * 0.6 : 0), -h / 2 + (h * i) / teeth);
    c.lineTo(-w / 2, h / 2);
    for (let i = teeth - 1; i > 0; i--) c.lineTo(-w / 2 + (i % 2 ? t + rnd() * t * 0.6 : 0), -h / 2 + (h * i) / teeth);
    c.closePath();
    c.globalAlpha = 0.86;
    shadow(c, 5, 2, 0.24);
    c.fillStyle = color;
    c.fill();
    noShadow(c);
    c.clip();
    pattern(c, w, h, color);
    c.globalAlpha = 1;
    // Translucent paper: faint creases and a sheen along the top.
    for (let i = 0; i < 6; i++) {
      const x = (rnd() - 0.5) * w;
      c.fillStyle = i % 2 ? "rgba(255,255,255,.16)" : "rgba(90,60,40,.05)";
      c.fillRect(x, -h / 2, 1 + rnd() * h * 0.12, h);
    }
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, "rgba(255,255,255,.28)");
    g.addColorStop(0.3, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(80,50,30,.1)");
    c.fillStyle = g;
    c.fillRect(-w / 2, -h / 2, w, h);
    c.restore();
  };
}
const stripes = tape((c, w, h) => {
  c.strokeStyle = "rgba(255,255,255,.62)";
  c.lineWidth = h * 0.17;
  c.beginPath();
  for (let x = -w / 2 - h; x < w / 2 + h; x += h * 0.48) { c.moveTo(x, h / 2 + 4); c.lineTo(x + h, -h / 2 - 4); }
  c.stroke();
});
const dots = tape((c, w, h) => {
  c.fillStyle = "rgba(255,255,255,.75)";
  c.beginPath();
  let row = 0;
  for (let y = -h / 2 + h * 0.18; y < h / 2; y += h * 0.32, row++)
    for (let x = -w / 2 + (row % 2) * h * 0.2; x < w / 2; x += h * 0.4) { c.moveTo(x + h * 0.065, y); c.arc(x, y, h * 0.065, 0, 7); }
  c.fill();
});
const gingham = tape((c, w, h, color) => {
  const s = h / 5;
  c.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 5; i += 2) c.fillRect(-w / 2, -h / 2 + i * s, w, s);
  for (let x = -w / 2; x < w / 2; x += s * 2) c.fillRect(x, -h / 2, s, h);
  c.fillStyle = shade(color, -0.12);
  c.globalAlpha *= 0.35;
  for (let x = -w / 2 + s; x < w / 2; x += s * 2) for (let i = 1; i < 5; i += 2) c.fillRect(x, -h / 2 + i * s, s, s);
});
const plain = tape(() => {});
const floral = tape((c, w, h, color) => {
  const rnd = seeded(5);
  let i = 0;
  for (let x = -w / 2 + h * 0.3; x < w / 2; x += h * 0.62, i++) {
    c.save();
    c.translate(x, (i % 2 ? 0.17 : -0.17) * h);
    c.rotate(rnd() * 3);
    c.scale(0.4, 0.4);
    blossom(c, h, h, "#fdf8ee", shade(color, -0.35));
    c.restore();
  }
});

// ---------- flowers ----------
function blossom(c: Ctx, w: number, h: number, color: string, heart = "#d8a546") {
  const r = Math.min(w, h) / 2;
  c.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    c.save();
    c.rotate((i * Math.PI * 2) / 5);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.46, -r * 1.02, 0, -r * 0.9);
    c.bezierCurveTo(r * 0.46, -r * 1.02, r * 0.62, -r * 0.35, 0, 0);
    c.fill();
    c.restore();
  }
  c.fillStyle = heart;
  c.beginPath();
  c.arc(0, 0, r * 0.2, 0, 7);
  c.fill();
}
const daisy: Draw = (c, w, h, color) => {
  const r = Math.min(w, h) / 2;
  const rnd = seeded(23);
  c.save();
  shadow(c, 5, 2.5, 0.26);
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 11; i++) {
      c.save();
      c.rotate(((i + layer * 0.5) * Math.PI * 2) / 11 + (rnd() - 0.5) * 0.12);
      const len = r * (0.94 - layer * 0.1 + rnd() * 0.06), b = r * 0.115;
      const g = c.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0.2, shade(color, -0.16));
      g.addColorStop(0.65, color);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-b * 1.3, -len * 0.5, -b * 1.1, -len, 0, -len);
      c.bezierCurveTo(b * 1.1, -len, b * 1.3, -len * 0.5, 0, 0);
      c.fill();
      inkLine(c, "rgba(96,72,46,.2)", r * 0.012);
      c.stroke();
      c.restore();
    }
    noShadow(c);
  }
  const g = c.createRadialGradient(-r * 0.06, -r * 0.08, 0, 0, 0, r * 0.26);
  g.addColorStop(0, "#efc75e");
  g.addColorStop(1, "#bf8630");
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r * 0.25, 0, 7);
  c.fill();
  c.fillStyle = "rgba(120,72,20,.4)";
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 7, d = Math.sqrt(rnd()) * r * 0.22;
    c.beginPath();
    c.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.016, 0, 7);
    c.fill();
  }
  c.restore();
};
const cosmos: Draw = (c, w, h, color) => {
  const r = Math.min(w, h) / 2;
  c.save();
  shadow(c, 5, 2.5, 0.24);
  for (let i = 0; i < 8; i++) {
    c.save();
    c.rotate((i * Math.PI) / 4 + (i % 2) * 0.05);
    const g = c.createLinearGradient(0, 0, 0, -r);
    g.addColorStop(0.1, shade(color, -0.28));
    g.addColorStop(0.5, color);
    g.addColorStop(1, shade(color, 0.3));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-r * 0.16, -r * 0.35, -r * 0.37, -r * 0.8, -r * 0.24, -r * 0.94);
    c.lineTo(-r * 0.1, -r * 0.88); c.lineTo(0, -r * 0.97); c.lineTo(r * 0.11, -r * 0.88); c.lineTo(r * 0.24, -r * 0.94);
    c.bezierCurveTo(r * 0.37, -r * 0.8, r * 0.16, -r * 0.35, 0, 0);
    c.fill();
    noShadow(c);
    inkLine(c, shade(color, -0.2), r * 0.012);
    c.globalAlpha = 0.5;
    c.beginPath();
    for (const o of [-0.1, 0, 0.1]) { c.moveTo(o * r * 0.4, -r * 0.3); c.lineTo(o * r * 1.2, -r * 0.78); }
    c.stroke();
    c.restore();
  }
  c.fillStyle = "#d8a546";
  c.beginPath();
  c.arc(0, 0, r * 0.15, 0, 7);
  c.fill();
  c.restore();
};
function leaf(c: Ctx, x: number, y: number, a: number, len: number, fat: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(len * 0.3, -fat, len * 0.8, -fat * 0.7, len, 0);
  c.bezierCurveTo(len * 0.8, fat * 0.7, len * 0.3, fat, 0, 0);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.28)";
  c.lineWidth = Math.max(0.6, fat * 0.09);
  c.beginPath();
  c.moveTo(len * 0.06, 0);
  c.lineTo(len * 0.9, 0);
  c.stroke();
  c.restore();
}
const sprig: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 4, 2, 0.2);
  inkLine(c, shade(color, -0.25), w * 0.02);
  c.beginPath();
  pen(c, w, h, [[0.04, 0.5], [-0.04, 0.2], [0.02, -0.15], [-0.03, -0.44]]);
  c.stroke();
  for (let i = 0; i < 7; i++) {
    const t = i / 6, y = h * (0.32 - t * 0.7), x = Math.sin(t * 5) * w * 0.035, s = 1 - t * 0.5;
    leaf(c, x, y, -0.62, w * 0.46 * s, w * 0.12 * s, shade(color, i % 2 ? 0.06 : -0.08));
    leaf(c, x, y - h * 0.035, Math.PI + 0.62, w * 0.46 * s, w * 0.12 * s, shade(color, i % 2 ? -0.1 : 0.04));
  }
  leaf(c, -w * 0.03, -h * 0.4, -Math.PI / 2 - 0.05, h * 0.1, w * 0.06, color);
  c.restore();
};
const lavender: Draw = (c, w, h, color) => {
  const rnd = seeded(31);
  c.save();
  shadow(c, 4, 2, 0.2);
  for (const [dx, tilt, top] of [[-0.18, -0.2, -0.3], [0.02, 0, -0.46], [0.2, 0.22, -0.26]] as const) {
    inkLine(c, "#7d8a62", w * 0.018);
    c.beginPath();
    pen(c, w, h, [[0.01, 0.49], [dx * 0.3, 0.2], [dx + tilt * 0.4, top]]);
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = (dx + tilt * 0.4 - (tilt * 0.4 + dx * 0.4) * t * 0.62) * w, y = (top + t * 0.38) * h, s = w * (0.045 + t * 0.03);
      for (const side of [-1, 1]) {
        c.fillStyle = shade(color, (rnd() - 0.5) * 0.36);
        c.beginPath();
        c.ellipse(x + side * s * 0.75, y, s * 0.62, s * 1.05, side * 0.6, 0, 7);
        c.fill();
      }
    }
  }
  leaf(c, 0, h * 0.34, -0.95, w * 0.34, w * 0.045, "#8b996e");
  leaf(c, 0, h * 0.38, Math.PI + 0.95, w * 0.3, w * 0.045, "#98a67b");
  c.restore();
};
const tulip: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 4, 2, 0.22);
  inkLine(c, "#7f8f66", w * 0.05);
  c.beginPath();
  pen(c, w, h, [[0.02, 0.49], [0.05, 0.2], [0, -0.14]]);
  c.stroke();
  leaf(c, w * 0.03, h * 0.44, -1.15, h * 0.46, w * 0.11, "#8c9c72");
  leaf(c, w * 0.02, h * 0.46, -2.05, h * 0.4, w * 0.1, "#9dac83");
  const petal = (dx: number, rot: number, t: number) => {
    c.save();
    c.translate(0, -h * 0.12);
    c.rotate(rot);
    c.fillStyle = shade(color, t);
    c.beginPath();
    c.moveTo(0, h * 0.02);
    c.bezierCurveTo(-w * 0.32 + dx, -h * 0.02, -w * 0.24 + dx, -h * 0.26, dx, -h * 0.36);
    c.bezierCurveTo(w * 0.24 + dx, -h * 0.26, w * 0.32 + dx, -h * 0.02, 0, h * 0.02);
    c.fill();
    c.restore();
  };
  petal(-w * 0.12, -0.12, -0.14);
  petal(w * 0.12, 0.12, -0.08);
  petal(0, 0, 0.12);
  c.restore();
};

// ---------- hearts and stars ----------
const heart: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 4, 2.4, 0.26);
  c.fillStyle = color;
  c.beginPath();
  heartPath(c, w, h);
  c.fill();
  noShadow(c);
  c.clip();
  c.translate(-w / 2, -h / 2);
  fillTile(c, fibreTile(), w, h, 220, 0.8);
  c.restore();
};
const heartLine: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.05);
  c.beginPath();
  pen(c, w, h, [[0.02, -0.2], [-0.2, -0.43], [-0.45, -0.22], [-0.3, 0.12], [0.02, 0.44], [0.32, 0.14], [0.46, -0.2], [0.22, -0.42], [0, -0.14]]);
  c.stroke();
};
const heartTrio: Draw = (c, w, h, color) => {
  for (const [x, y, s, r, line] of [[-0.24, 0.1, 0.46, -0.2, 0], [0.2, -0.14, 0.54, 0.16, 1], [0.24, 0.36, 0.24, 0.1, 0]] as const) {
    c.save();
    c.translate(x * w, y * h);
    c.rotate(r);
    if (line) heartLine(c, w * s, h * s * 1.05, color);
    else { c.fillStyle = color; c.beginPath(); heartPath(c, w * s, h * s * 1.05); c.fill(); }
    c.restore();
  }
};
const star: Draw = (c, w, h, color) => {
  c.save();
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 0.225 : 0.46;
    c.lineTo(Math.cos(a) * r * w, Math.sin(a) * r * h + h * 0.03);
  }
  c.closePath();
  shadow(c, 4, 2.4, 0.26);
  inkLine(c, color, w * 0.07);
  c.stroke();
  c.fillStyle = color;
  c.fill();
  noShadow(c);
  c.clip();
  c.translate(-w / 2, -h / 2);
  fillTile(c, fibreTile(), w, h, 220, 0.8);
  c.restore();
};
const starLine: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.042);
  c.beginPath();
  const p = [[-0.28, 0.45], [0.02, -0.46], [0.29, 0.43], [-0.46, -0.1], [0.46, -0.13], [-0.3, 0.47]];
  p.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
  c.stroke();
};
const twinkles: Draw = (c, w, h, color) => {
  c.fillStyle = color;
  for (const [x, y, s] of [[-0.12, 0.08, 0.38], [0.3, -0.3, 0.19], [0.32, 0.32, 0.13]] as const) {
    const r = s * w, cx0 = x * w, cy0 = y * h;
    c.beginPath();
    c.moveTo(cx0, cy0 - r);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      c.quadraticCurveTo(cx0 + Math.cos(a - Math.PI / 4) * r * 0.12, cy0 + Math.sin(a - Math.PI / 4) * r * 0.12, cx0 + Math.cos(a) * r * 0.78, cy0 + Math.sin(a) * r * (i % 2 ? 1 : 0.78));
    }
    c.closePath();
    c.fill();
  }
};

// ---------- doodles ----------
const line = (pts: [number, number][], k = 0.02): Draw => (c, w, h, color) => {
  inkLine(c, color, Math.max(2, Math.hypot(w, h) * k));
  c.beginPath();
  pen(c, w, h, pts);
  c.stroke();
};
const squiggle: Draw = line([[-0.48, 0.1], [-0.38, -0.32], [-0.26, 0.3], [-0.13, -0.3], [0, 0.3], [0.13, -0.3], [0.26, 0.28], [0.38, -0.3], [0.48, 0.05]]);
const underline: Draw = (c, w, h, color) => {
  inkLine(c, color, Math.max(2, w * 0.017));
  c.beginPath();
  pen(c, w, h, [[-0.48, -0.1], [-0.1, -0.3], [0.46, -0.26], [0.1, 0.02], [-0.3, 0.2], [0.1, 0.16], [0.32, 0.22]]);
  c.stroke();
};
const arrow: Draw = (c, w, h, color) => {
  inkLine(c, color, Math.max(2, w * 0.026));
  c.beginPath();
  pen(c, w, h, [[-0.46, -0.3], [-0.2, -0.38], [0.04, -0.2], [0.02, 0.12], [-0.14, 0.1], [-0.08, -0.14], [0.16, -0.1], [0.4, 0.3]]);
  c.stroke();
  c.beginPath();
  c.moveTo(w * 0.2, h * 0.31); c.lineTo(w * 0.42, h * 0.34); c.lineTo(w * 0.42, h * 0.02);
  c.stroke();
};
const sun: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.032);
  c.beginPath();
  pen(c, w, h, [[0, -0.2], [0.17, -0.12], [0.2, 0.06], [0.08, 0.2], [-0.12, 0.18], [-0.21, 0.02], [-0.14, -0.15]], true);
  c.stroke();
  c.beginPath();
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2, o = i % 2 ? 0.44 : 0.38;
    c.moveTo(Math.cos(a) * 0.28 * w, Math.sin(a) * 0.28 * h);
    c.lineTo(Math.cos(a + 0.05) * o * w, Math.sin(a + 0.05) * o * h);
  }
  c.stroke();
};
const cloud: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.024);
  c.beginPath();
  c.arc(-w * 0.26, h * 0.12, h * 0.26, 1.7, 4.5);
  c.arc(-w * 0.06, -h * 0.12, h * 0.3, 3.5, 5.9);
  c.arc(w * 0.22, h * 0.06, h * 0.3, 4.5, 7.6);
  c.lineTo(-w * 0.28, h * 0.38);
  c.stroke();
};
const moon: Draw = (c, w, h, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, 0, w * 0.44, 0.9, 5.4);
  c.bezierCurveTo(-w * 0.02, -h * 0.3, -w * 0.02, h * 0.22, w * 0.275, h * 0.345);
  c.fill();
};
const loop: Draw = (c, w, h, color) => {
  inkLine(c, color, Math.max(2, w * 0.014));
  c.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = -2 + (i / 90) * 13.2, k = 0.44 + 0.03 * Math.sin(a * 0.7);
    const x = Math.cos(a) * k * w, y = Math.sin(a) * k * h * 0.96;
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.stroke();
};
const sparks: Draw = (c, w, h, color) => {
  inkLine(c, color, w * 0.05);
  c.beginPath();
  for (const [a, r0, r1] of [[-2.7, 0.22, 0.46], [-2.1, 0.24, 0.5], [-1.5, 0.22, 0.46]] as const) {
    c.moveTo(w * 0.25 + Math.cos(a) * r0 * w * 1.3, h * 0.42 + Math.sin(a) * r0 * h * 1.3);
    c.lineTo(w * 0.25 + Math.cos(a) * r1 * w * 1.5, h * 0.42 + Math.sin(a) * r1 * h * 1.5);
  }
  c.stroke();
};
const bow: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 4, 2.4, 0.24);
  const dark = shade(color, -0.2);
  const tail = (s: number) => {
    c.fillStyle = shade(color, -0.07);
    c.beginPath();
    c.moveTo(0, -h * 0.12);
    c.bezierCurveTo(s * w * 0.06, h * 0.1, s * w * 0.16, h * 0.3, s * w * 0.34, h * 0.44);
    c.lineTo(s * w * 0.21, h * 0.4); c.lineTo(s * w * 0.17, h * 0.49);
    c.bezierCurveTo(s * w * 0.06, h * 0.3, s * w * 0.0, h * 0.1, 0, -h * 0.12);
    c.fill();
  };
  const wing = (s: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -h * 0.14);
    c.bezierCurveTo(s * w * 0.14, -h * 0.4, s * w * 0.4, -h * 0.58, s * w * 0.47, -h * 0.34);
    c.bezierCurveTo(s * w * 0.51, -h * 0.12, s * w * 0.44, h * 0.14, s * w * 0.32, h * 0.1);
    c.bezierCurveTo(s * w * 0.18, h * 0.06, s * w * 0.1, -h * 0.04, 0, -h * 0.14);
    c.fill();
    noShadow(c);
    inkLine(c, dark, w * 0.012);
    c.beginPath();
    c.moveTo(s * w * 0.06, -h * 0.15);
    c.quadraticCurveTo(s * w * 0.2, -h * 0.24, s * w * 0.31, -h * 0.24);
    c.moveTo(s * w * 0.06, -h * 0.11);
    c.quadraticCurveTo(s * w * 0.18, -h * 0.1, s * w * 0.28, -h * 0.02);
    c.stroke();
    shadow(c, 4, 2.4, 0.24);
  };
  tail(-1); tail(1); wing(-1); wing(1);
  c.fillStyle = shade(color, 0.12);
  c.beginPath();
  c.roundRect(-w * 0.062, -h * 0.23, w * 0.124, h * 0.2, w * 0.045);
  c.fill();
  c.restore();
};

// ---------- clips and pins ----------
const paperClip: Draw = (c, w, h, color) => {
  const wire = () => {
    c.beginPath();
    c.moveTo(-w * 0.2, -h * 0.24);
    c.lineTo(-w * 0.2, h * 0.28);
    c.arc(w * 0.02, h * 0.28, w * 0.22, Math.PI, 0, true);
    c.lineTo(w * 0.24, -h * 0.3);
    c.arc(-w * 0.06, -h * 0.3, w * 0.3, 0, Math.PI, true);
    c.lineTo(-w * 0.36, h * 0.3);
    c.arc(0, h * 0.3, w * 0.36, Math.PI, 0, true);
    c.lineTo(w * 0.36, -h * 0.16);
  };
  c.save();
  c.lineCap = "round";
  shadow(c, 3, 3, 0.4);
  c.strokeStyle = shade(color, -0.3);
  c.lineWidth = w * 0.115;
  wire();
  c.stroke();
  noShadow(c);
  c.strokeStyle = color;
  c.lineWidth = w * 0.08;
  wire();
  c.stroke();
  c.translate(-w * 0.014, -w * 0.014);
  c.strokeStyle = "rgba(255,255,255,.7)";
  c.lineWidth = w * 0.026;
  wire();
  c.stroke();
  c.restore();
};
const pin: Draw = (c, w, h, color) => {
  const r = w * 0.36;
  c.save();
  shadow(c, 7, 6, 0.42);
  c.fillStyle = shade(color, -0.22);
  c.beginPath();
  c.arc(0, h * 0.02, r, 0, 7);
  c.fill();
  noShadow(c);
  const g = c.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.05, 0, 0, r);
  g.addColorStop(0, shade(color, 0.7));
  g.addColorStop(0.35, color);
  g.addColorStop(1, shade(color, -0.24));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, -h * 0.02, r * 0.94, 0, 7);
  c.fill();
  c.restore();
};
const corner: Draw = (c, w, h, color) => {
  c.save();
  shadow(c, 3, 1.5, 0.3);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2); c.lineTo(-w / 2, h / 2);
  c.closePath();
  c.fill();
  noShadow(c);
  c.strokeStyle = "rgba(255,255,255,.35)";
  c.lineWidth = w * 0.02;
  c.beginPath();
  c.moveTo(w * 0.34, -h * 0.43); c.lineTo(-w * 0.43, h * 0.34);
  c.stroke();
  c.restore();
};

// ---------- labels ----------
const tag: Draw = (c, w, h, color, text) => {
  const n = h * 0.3;
  paper(c, w, h, color, () => {
    c.moveTo(-w / 2 + n, -h / 2); c.lineTo(w / 2, -h / 2); c.lineTo(w / 2, h / 2); c.lineTo(-w / 2 + n, h / 2);
    c.lineTo(-w / 2, h / 2 - n); c.lineTo(-w / 2, -h / 2 + n); c.closePath();
    c.moveTo(-w / 2 + n * 1.05, 0);
    c.arc(-w / 2 + n * 0.8, 0, h * 0.075, 0, 7, true);
  });
  inkLine(c, "#a08562", h * 0.022);
  c.beginPath();
  c.arc(-w / 2 + n * 0.8, 0, h * 0.11, 0, 7);
  c.stroke();
  labelText(c, text, w * 0.7, h * 0.46, "caveat", n * 0.55);
};
const vintageLabel: Draw = (c, w, h, color, text) => {
  const q = h * 0.17;
  const shape = (i: number) => {
    const a = -w / 2 + i, b = -h / 2 + i, e = w / 2 - i, f = h / 2 - i;
    c.moveTo(a + q, b); c.lineTo(e - q, b); c.arc(e, b, q, Math.PI, Math.PI / 2, true);
    c.lineTo(e, f - q); c.arc(e, f, q, -Math.PI / 2, Math.PI, true);
    c.lineTo(a + q, f); c.arc(a, f, q, 0, -Math.PI / 2, true);
    c.lineTo(a, b + q); c.arc(a, b, q, Math.PI / 2, 0, true);
  };
  paper(c, w, h, color, () => shape(0));
  inkLine(c, "rgba(110,80,52,.65)", h * 0.018);
  c.beginPath(); shape(h * 0.07); c.stroke();
  labelText(c, text, w * 0.72, h * 0.42, "caslon");
};
const ticket: Draw = (c, w, h, color, text) => {
  const q = h * 0.13;
  paper(c, w, h, color, () => {
    c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2); c.lineTo(w / 2, -q); c.arc(w / 2, 0, q, -Math.PI / 2, Math.PI / 2, true);
    c.lineTo(w / 2, h / 2); c.lineTo(-w / 2, h / 2); c.lineTo(-w / 2, q); c.arc(-w / 2, 0, q, Math.PI / 2, -Math.PI / 2, true);
    c.closePath();
  });
  inkLine(c, "rgba(110,80,52,.6)", h * 0.016);
  c.strokeRect(-w * 0.43, -h * 0.38, w * 0.86, h * 0.76);
  c.setLineDash([h * 0.045, h * 0.05]);
  c.beginPath();
  c.moveTo(w * 0.23, -h * 0.38); c.lineTo(w * 0.23, h * 0.38);
  c.stroke();
  c.setLineDash([]);
  labelText(c, text, w * 0.58, h * 0.36, "caslon", -w * 0.1);
  c.save();
  c.translate(w * 0.33, 0);
  starLine(c, h * 0.3, h * 0.3, "rgba(110,80,52,.75)");
  c.restore();
};
const note: Draw = (c, w, h, color, text) => {
  const rnd = seeded(19);
  paper(c, w, h, color, () => {
    c.moveTo(-w / 2, -h / 2 + 2);
    c.lineTo(w / 2, -h / 2);
    c.lineTo(w / 2, h / 2 - h * 0.06);
    for (let i = 0; i <= 26; i++) c.lineTo(w / 2 - (w * i) / 26, h / 2 - rnd() * h * 0.08);
    c.closePath();
  });
  c.strokeStyle = "rgba(110,130,146,.38)";
  c.lineWidth = 1.4;
  c.beginPath();
  for (let y = -h / 2 + h * 0.2; y < h * 0.4; y += h * 0.16) { c.moveTo(-w / 2, y); c.lineTo(w / 2, y); }
  c.stroke();
  labelText(c, text, w * 0.84, h * 0.3);
};
const stamp: Draw = (c, w, h, color) => {
  const n = 7, m = 9, r = w / (n * 2) / 1.7;
  const teeth = (x0: number, y0: number, x1: number, y1: number, k: number) => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < k; i++) {
      const t = (i + 0.5) / k;
      c.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, a + Math.PI, a, true);
    }
    c.lineTo(x1, y1);
  };
  paper(c, w, h, "#fbf5e8", () => {
    c.moveTo(-w / 2, -h / 2);
    teeth(-w / 2, -h / 2, w / 2, -h / 2, n); teeth(w / 2, -h / 2, w / 2, h / 2, m);
    teeth(w / 2, h / 2, -w / 2, h / 2, n); teeth(-w / 2, h / 2, -w / 2, -h / 2, m);
  });
  c.fillStyle = color;
  c.fillRect(-w * 0.37, -h * 0.39, w * 0.74, h * 0.78);
  c.save();
  c.translate(0, h * 0.02);
  c.scale(0.5, 0.5);
  tulip(c, w * 0.9, h * 1.15, "#fbf5e8");
  c.restore();
};
const postmark: Draw = (c, w, h, color, text) => {
  const r = h * 0.44, x = -w / 2 + h / 2;
  c.save();
  c.globalAlpha = 0.75;
  inkLine(c, color, h * 0.02);
  c.beginPath(); c.arc(x, 0, r, 0, 7); c.stroke();
  c.beginPath(); c.arc(x, 0, r * 0.7, 0, 7); c.stroke();
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    const y = (i - 2) * h * 0.14;
    const sx = x + Math.sqrt(Math.max(0, r * r - y * y));
    c.moveTo(sx, y);
    const n = (w / 2 - sx) / 3;
    for (let j = 0; j < 3; j++) c.bezierCurveTo(sx + n * (j + 0.3), y - h * 0.07, sx + n * (j + 0.7), y + h * 0.07, sx + n * (j + 1), y);
    c.stroke();
  }
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let s = h * 0.24;
  const t = text ?? "";
  do { c.font = fontCss("caslon", s); s *= 0.92; } while (c.measureText(t).width > r * 1.2 && s > 4);
  c.fillText(t, x, 0);
  c.restore();
};

const d = (kind: string, name: string, group: DecorationGroup, w: number, h: number, colors: string[], draw: Draw, label?: string): Decoration =>
  ({ kind, name, group, w, h, colors, draw, label });

export const DECORATIONS: Decoration[] = [
  d("tape-stripe", "Striped tape", "Washi tape", 260, 62, TAPE, stripes),
  d("tape-dot", "Dotted tape", "Washi tape", 260, 62, TAPE, dots),
  d("tape-gingham", "Gingham tape", "Washi tape", 260, 62, TAPE, gingham),
  d("tape-floral", "Floral tape", "Washi tape", 260, 62, TAPE, floral),
  d("tape-plain", "Plain tape", "Washi tape", 220, 62, TAPE, plain),
  d("daisy", "Daisy", "Flowers", 170, 170, PETAL, daisy),
  d("cosmos", "Cosmos", "Flowers", 170, 170, [PETAL[1], ...PETAL.filter((_, i) => i !== 1)], cosmos),
  d("tulip", "Tulip", "Flowers", 150, 290, [PETAL[1], ...PETAL.filter((_, i) => i !== 1)], tulip),
  d("lavender", "Lavender", "Flowers", 180, 320, ["#a795c4", "#9fb8c9", "#d9a9a4", "#c79a4b"], lavender),
  d("sprig", "Leaf sprig", "Flowers", 170, 320, ["#8fa37a", "#a7a06c", "#7f9a92", "#b08a5e"], sprig),
  d("heart", "Paper heart", "Hearts and stars", 120, 110, SOFT, heart),
  d("heart-line", "Pen heart", "Hearts and stars", 110, 100, [PEN[1], ...PEN.filter((_, i) => i !== 1)], heartLine),
  d("heart-trio", "Three hearts", "Hearts and stars", 170, 170, SOFT, heartTrio),
  d("star", "Paper star", "Hearts and stars", 120, 120, [SOFT[2], "#ebd9a0", ...SOFT.filter((_, i) => i !== 2)], star),
  d("star-line", "Pen star", "Hearts and stars", 110, 110, PEN, starLine),
  d("twinkles", "Twinkles", "Hearts and stars", 130, 130, [PEN[4], ...PEN.filter((_, i) => i !== 4)], twinkles),
  d("bow", "Ribbon bow", "Doodles", 220, 180, SOFT, bow),
  d("arrow", "Loopy arrow", "Doodles", 190, 150, PEN, arrow),
  d("squiggle", "Squiggle", "Doodles", 260, 50, PEN, squiggle),
  d("underline", "Underline", "Doodles", 300, 60, PEN, underline),
  d("loop", "Pen circle", "Doodles", 260, 200, PEN, loop),
  d("sparks", "Surprise lines", "Doodles", 90, 90, PEN, sparks),
  d("sun", "Sun", "Doodles", 160, 160, [PEN[4], ...PEN.filter((_, i) => i !== 4)], sun),
  d("cloud", "Cloud", "Doodles", 190, 120, [PEN[3], ...PEN.filter((_, i) => i !== 3)], cloud),
  d("moon", "Moon", "Doodles", 110, 110, [PEN[4], ...PEN.filter((_, i) => i !== 4)], moon),
  d("clip", "Paper clip", "Clips and pins", 52, 150, ["#b9b4aa", "#cda45c", "#d59a93", "#8fa37a", "#8aa9b8"], paperClip),
  d("pin", "Push pin", "Clips and pins", 70, 70, ["#c46a62", "#cda45c", "#8fa37a", "#7f9fb3", "#f3ead8"], pin),
  d("corner", "Photo corner", "Clips and pins", 80, 80, ["#5b4636", "#c9a981", "#f7efdd", "#8a9474"], corner),
  d("tag", "Gift tag", "Labels", 280, 120, PAPER, tag, "with love"),
  d("vintage-label", "Vintage label", "Labels", 320, 140, PAPER, vintageLabel, "Memories"),
  d("ticket", "Ticket", "Labels", 330, 140, [PAPER[2], ...PAPER.filter((_, i) => i !== 2)], ticket, "Admit two"),
  d("note", "Torn note", "Labels", 300, 220, PAPER, note, "remember this"),
  d("stamp", "Postage stamp", "Labels", 130, 160, ["#d98f86", "#8fa37a", "#8aa9b8", "#c79a4b", "#a795c4"], stamp),
  d("postmark", "Postmark", "Labels", 260, 130, PEN, postmark, "2026"),
  ...MAGAZINE_STICKERS,
];
const byKind = new Map(DECORATIONS.map((x) => [x.kind, x]));
export const decoration = (kind: string) => byKind.get(kind) ?? DECORATIONS[0];

