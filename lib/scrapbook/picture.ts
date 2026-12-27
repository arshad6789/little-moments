import { fibreTile, fillTile, grainTile } from "@/lib/print/textures";
import { drawCropped } from "@/lib/print/crop";
import { seeded } from "@/lib/utils";
import { heartPath, inkLine, luma, noShadow, shade, shadow, type Ctx } from "./draw-kit";
import type { PictureEl, PictureFrame, PictureLook, PictureShape } from "./types";

export const SHAPES: { id: PictureShape; name: string }[] = [
  { id: "rect", name: "Rectangle" }, { id: "rounded", name: "Rounded" }, { id: "arch", name: "Arch" }, { id: "oval", name: "Oval" },
  { id: "heart", name: "Heart" }, { id: "star", name: "Star" }, { id: "flower", name: "Flower" }, { id: "scallop", name: "Scallop" }, { id: "torn", name: "Torn" },
];
export const FRAMES: { id: PictureFrame; name: string }[] = [
  { id: "none", name: "No frame" }, { id: "border", name: "Border" }, { id: "instant", name: "Instant" }, { id: "sticker", name: "Cut out" }, { id: "stack", name: "Stack" },
  { id: "stamp", name: "Stamp" }, { id: "film", name: "Film" }, { id: "camera", name: "Camera" }, { id: "player", name: "Player" },
];
export const LOOKS: { id: PictureLook; name: string }[] = [{ id: "natural", name: "As taken" }, { id: "film", name: "Film" }, { id: "mono", name: "Mono" }];
export const FRAME_TINTS = [
  { value: "#ffffff", name: "White" }, { value: "#f7efdd", name: "Cream" }, { value: "#f0cfca", name: "Pink" }, { value: "#c5d6e6", name: "Blue" },
  { value: "#d5dec8", name: "Sage" }, { value: "#a9a7a1", name: "Grey" }, { value: "#26211f", name: "Black" },
];
/** These bring their own outline, so a shape choice would do nothing. */
export const usesShape = (f: PictureFrame) => f === "none" || f === "sticker" || f === "border";

export interface Rect { x: number; y: number; w: number; h: number }

/** The picture area inside the element's box, centred on the origin. */
export function pictureRect(frame: PictureFrame, w: number, h: number): Rect {
  const m = Math.min(w, h);
  const inset = (l: number, t: number, r: number, b: number): Rect => ({ x: -w / 2 + l, y: -h / 2 + t, w: w - l - r, h: h - t - b });
  switch (frame) {
    case "border": case "stack": return inset(m * 0.045, m * 0.045, m * 0.045, m * 0.045);
    case "instant": return inset(w * 0.06, w * 0.06, w * 0.06, Math.min(h * 0.24, w * 0.2));
    case "stamp": return inset(m * 0.09, m * 0.09, m * 0.09, m * 0.09);
    case "film": return inset(w * 0.13, h * 0.02, w * 0.13, h * 0.02);
    case "camera": return inset(w * 0.055, h * 0.14, w * 0.285, h * 0.1);
    case "player": return inset(w * 0.07, w * 0.07, w * 0.07, h * 0.36);
    default: return inset(0, 0, 0, 0);
  }
}

/** A ragged outline. Steps are a fixed size, so big and small pieces tear alike. */
export function tornEdge(c: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, depth: number, move = false) {
  const rnd = seeded(seed);
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(6, Math.round(len / 13));
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  let drift = 0;
  for (let i = 0; i <= n; i++) {
    drift = drift * 0.82 + (rnd() - 0.5) * depth * 0.95;
    const t = i / n, d = i === 0 || i === n ? 0 : drift + (rnd() - 0.5) * depth * 0.5;
    const x = x0 + (x1 - x0) * t + nx * d, y = y0 + (y1 - y0) * t + ny * d;
    if (move && i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
}
function tornBox(c: Ctx, r: Rect, seed: number, depth: number, inset = 0) {
  const a = r.x + inset, b = r.y + inset, e = r.x + r.w - inset, f = r.y + r.h - inset;
  tornEdge(c, a, b, e, b, seed, depth, true);
  tornEdge(c, e, b, e, f, seed + 1, depth);
  tornEdge(c, e, f, a, f, seed + 2, depth);
  tornEdge(c, a, f, a, b, seed + 3, depth);
  c.closePath();
}

export function shapePath(c: Ctx, shape: PictureShape, r: Rect) {
  const { x, y, w, h } = r, cx = x + w / 2, cy = y + h / 2;
  switch (shape) {
    case "rounded": c.roundRect(x, y, w, h, Math.min(w, h) * 0.09); break;
    case "arch": { const q = w / 2; c.moveTo(x, y + h); c.lineTo(x, y + Math.min(q, h)); c.ellipse(cx, y + Math.min(q, h), q, Math.min(q, h), 0, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); break; }
    case "oval": c.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2); break;
    case "heart": {
      // heartPath is drawn around the origin; Path2D lets it be placed without touching the clip transform.
      const m = c.getTransform();
      c.translate(cx, cy);
      heartPath(c, w * 1.02, h * 1.04);
      c.closePath();
      c.setTransform(m);
      break;
    }
    case "star": {
      const p = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? 0.3 : 0.5; return [cx + Math.cos(a) * q * w, cy + h * 0.03 + Math.sin(a) * q * h] as const; });
      p.forEach(([a, b], i) => { const [e, f] = p[(i + 1) % 10]; if (!i) c.moveTo((a + p[9][0]) / 2, (b + p[9][1]) / 2); c.quadraticCurveTo(a, b, (a + e) / 2, (b + f) / 2); });
      c.closePath();
      break;
    }
    case "flower": case "scallop": {
      const n = shape === "flower" ? 6 : 16, k = shape === "flower" ? 0.13 : 0.035;
      for (let i = 0; i <= 180; i++) {
        const a = (i / 180) * Math.PI * 2, q = 0.5 - k + k * Math.abs(Math.cos((a * n) / 2)) ** 0.7;
        const px = cx + Math.cos(a) * q * w, py = cy + Math.sin(a) * q * h;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.closePath();
      break;
    }
    case "torn": tornBox(c, r, Math.round(w * 3 + h), 9, 6); break;
    default: c.rect(x, y, w, h);
  }
}

function card(c: Ctx, color: string, path: () => void, w: number, h: number) {
  c.save();
  c.beginPath();
  path();
  shadow(c, 9, 4, 0.32);
  c.fillStyle = color;
  c.fill();
  noShadow(c);
  c.clip();
  c.translate(-w / 2, -h / 2);
  fillTile(c, fibreTile(), w, h, 420, 0.3);
  fillTile(c, grainTile(), w, h, 300, 0.25);
  c.restore();
}

function perforated(c: Ctx, w: number, h: number) {
  const q = Math.min(w, h) * 0.022;
  const side = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(4, Math.round(len / (q * 3.6))), a = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; c.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, q, a + Math.PI, a, true); }
    c.lineTo(x1, y1);
  };
  c.moveTo(-w / 2, -h / 2);
  side(-w / 2, -h / 2, w / 2, -h / 2); side(w / 2, -h / 2, w / 2, h / 2); side(w / 2, h / 2, -w / 2, h / 2); side(-w / 2, h / 2, -w / 2, -h / 2);
  c.closePath();
}

function cameraBody(c: Ctx, w: number, h: number, color: string) {
  const dark = shade(color, -0.55), line = Math.max(1.5, w * 0.005);
  c.save();
  shadow(c, 10, 5, 0.36);
  c.fillStyle = dark;
  c.beginPath();
  c.roundRect(-w * 0.27, -h * 0.5, w * 0.2, h * 0.12, h * 0.03);
  c.roundRect(w * 0.2, -h * 0.5, w * 0.1, h * 0.12, h * 0.02);
  c.roundRect(w * 0.33, -h * 0.49, w * 0.11, h * 0.12, h * 0.02);
  c.fill();
  const g = c.createLinearGradient(0, -h * 0.44, 0, h * 0.5);
  g.addColorStop(0, shade(color, 0.22));
  g.addColorStop(0.5, color);
  g.addColorStop(1, shade(color, -0.2));
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(-w / 2, -h * 0.44, w, h * 0.94, h * 0.09);
  c.fill();
  noShadow(c);
  // Leather grip
  c.fillStyle = "#8a5a3c";
  c.beginPath();
  c.roundRect(w * 0.4, -h * 0.34, w * 0.085, h * 0.72, h * 0.05);
  c.fill();
  // Screen bezel
  const s = pictureRect("camera", w, h), b = h * 0.022;
  c.fillStyle = "#1d1a1a";
  c.beginPath();
  c.roundRect(s.x - b, s.y - b, s.w + b * 2, s.h + b * 2, h * 0.03);
  c.fill();
  // Dial and buttons
  const dx = w * 0.305, dy = h * 0.1, r = h * 0.135;
  c.fillStyle = dark;
  c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill();
  c.fillStyle = shade(color, -0.25);
  c.beginPath(); c.arc(dx, dy, r * 0.46, 0, 7); c.fill();
  c.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(dx + Math.cos((i * Math.PI) / 2) * r * 0.73, dy + Math.sin((i * Math.PI) / 2) * r * 0.73, r * 0.07, 0, 7); c.fill(); }
  c.fillStyle = dark;
  for (const [x, y] of [[0.26, -0.14], [0.35, -0.14], [0.26, 0.34], [0.35, 0.34]] as const) { c.beginPath(); c.roundRect(w * x - h * 0.038, h * y - h * 0.026, h * 0.076, h * 0.052, h * 0.02); c.fill(); }
  c.fillStyle = "#d1574d";
  c.beginPath(); c.arc(w * 0.35, -h * 0.29, h * 0.02, 0, 7); c.fill();
  inkLine(c, shade(color, -0.35), line);
  c.beginPath(); c.roundRect(-w / 2, -h * 0.44, w, h * 0.94, h * 0.09); c.stroke();
  c.restore();
}

function playerCard(c: Ctx, w: number, h: number, color: string) {
  const light = luma(color) > 150, fg = light ? "#2f2a2b" : "#ffffff";
  c.save();
  shadow(c, 16, 7, 0.34);
  c.globalAlpha = light ? 0.94 : 0.84;
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, w * 0.09);
  c.fill();
  noShadow(c);
  const x0 = -w * 0.41, x1 = w * 0.41, y0 = h * 0.215;
  const bar = (y: number, at: number, t: number, a = x0, b = x1) => {
    c.lineCap = "round";
    c.lineWidth = t;
    c.strokeStyle = fg;
    c.globalAlpha = 0.35;
    c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke();
    c.globalAlpha = 1;
    c.beginPath(); c.moveTo(a, y); c.lineTo(a + (b - a) * at, y); c.stroke();
  };
  bar(y0, 0.68, h * 0.0085);
  c.fillStyle = fg;
  c.beginPath(); c.arc(x0 + (x1 - x0) * 0.68, y0, h * 0.012, 0, 7); c.fill();
  // Back, pause, forward
  const y = h * 0.315, s = h * 0.03;
  c.beginPath();
  for (const d of [-1, 1]) for (const o of [0, 1]) {
    const x = d * (w * 0.2 + o * s * 1.05);
    c.moveTo(x, y - s * 0.85); c.lineTo(x + d * s * 1.1, y); c.lineTo(x, y + s * 0.85); c.closePath();
  }
  c.roundRect(-s * 0.92, y - s * 1.15, s * 0.6, s * 2.3, s * 0.12);
  c.roundRect(s * 0.32, y - s * 1.15, s * 0.6, s * 2.3, s * 0.12);
  c.fill();
  bar(h * 0.42, 0.42, h * 0.007, -w * 0.27, w * 0.27);
  c.beginPath(); c.arc(-w * 0.27 + w * 0.54 * 0.42, h * 0.42, h * 0.013, 0, 7); c.fill();
  c.restore();
}

export interface Source { image: CanvasImageSource; width: number; height: number }

/** Draws a picture element centred on the origin, including its frame. */
export function drawPicture(c: Ctx, el: PictureEl, src: Source | null) {
  const { w, h, frame } = el;
  const m = Math.min(w, h);
  const r = pictureRect(frame, w, h);
  const shape: PictureShape = usesShape(frame) ? el.shape : "rect";
  c.save();

  if (frame === "border" || frame === "instant") {
    // A shaped picture gets a card of the same shape.
    card(c, el.color, () => shapePath(c, frame === "border" && shape !== "torn" ? shape : "rect", { x: -w / 2, y: -h / 2, w, h }), w, h);
  } else if (frame === "stack") {
    for (const [rot, dx, dy] of [[0.075, 0.02, 0.025], [-0.05, -0.015, 0.012]] as const) {
      c.save();
      c.rotate(rot);
      c.translate(w * dx, h * dy);
      card(c, shade(el.color, -0.12), () => c.rect(-w / 2, -h / 2, w, h), w, h);
      c.restore();
    }
    card(c, el.color, () => c.rect(-w / 2, -h / 2, w, h), w, h);
  } else if (frame === "stamp") {
    card(c, el.color, () => perforated(c, w, h), w, h);
  } else if (frame === "film") {
    c.fillStyle = "#151212";
    c.fillRect(-w / 2, -h / 2 - 0.5, w, h + 1);
    const n = Math.max(3, Math.round(h / (w * 0.12))), step = h / n, s = Math.min(w * 0.062, step * 0.58);
    c.fillStyle = "#f3ecdf";
    c.beginPath();
    for (let i = 0; i < n; i++) for (const x of [-w / 2 + w * 0.033, w / 2 - w * 0.033 - s]) c.roundRect(x, -h / 2 + step * (i + 0.5) - s / 2, s, s, s * 0.2);
    c.fill();
  } else if (frame === "camera") cameraBody(c, w, h, el.color);
  else if (frame === "player") playerCard(c, w, h, el.color);
  else if (frame === "sticker") {
    c.save();
    c.beginPath();
    shapePath(c, shape, r);
    shadow(c, 8, 4, 0.34);
    inkLine(c, el.color, m * 0.075);
    c.stroke();
    c.fillStyle = el.color;
    c.fill();
    c.restore();
  } else if (shape === "torn") {
    // The white fibre that shows along a real tear.
    card(c, "#fdfbf6", () => tornBox(c, r, Math.round(w * 3 + h) + 40, 10, 0), w, h);
  }

  c.save();
  c.beginPath();
  shapePath(c, shape, frame === "sticker" && shape === "torn" ? { x: r.x, y: r.y, w: r.w, h: r.h } : r);
  c.clip();
  if (src) {
    c.translate(r.x, r.y);
    drawCropped(c, src.image, src.width, src.height, el.crop, r.w, r.h);
  } else {
    const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    g.addColorStop(0, "#c3c2b4");
    g.addColorStop(1, "#a3a498");
    c.fillStyle = g;
    c.fillRect(r.x, r.y, r.w, r.h);
    // A hairline keeps neighbouring empty frames apart.
    c.strokeStyle = "rgba(255,255,255,.75)";
    c.lineWidth = 3;
    c.strokeRect(r.x, r.y, r.w, r.h);
  }
  c.restore();

  if (frame === "border" || frame === "instant" || frame === "stack" || frame === "stamp") {
    c.strokeStyle = "rgba(60,42,26,.22)";
    c.lineWidth = 1.2;
    c.beginPath();
    shapePath(c, shape, r);
    c.stroke();
  }
  if (frame === "camera") {
    c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(0.35, "rgba(255,255,255,.03)"); g.addColorStop(0.36, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(r.x, r.y, r.w, r.h);
  }
  c.restore();
}
