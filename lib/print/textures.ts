import { ctx2d, makeCanvas, seeded } from "@/lib/utils";

/** Seamless tiles, drawn once and reused as patterns everywhere. */
const T = 512;
let grain: HTMLCanvasElement | null = null;
let fibre: HTMLCanvasElement | null = null;

export function grainTile() {
  if (grain) return grain;
  const c = makeCanvas(T, T);
  const x = ctx2d(c);
  const img = x.createImageData(T, T);
  const rnd = seeded(41);
  for (let p = 0; p < img.data.length; p += 4) {
    const n = rnd() + rnd() - 1;
    img.data[p] = n > 0 ? 255 : 74;
    img.data[p + 1] = n > 0 ? 252 : 56;
    img.data[p + 2] = n > 0 ? 244 : 38;
    img.data[p + 3] = Math.abs(n) * 62;
  }
  x.putImageData(img, 0, 0);
  return (grain = c);
}

export function fibreTile() {
  if (fibre) return fibre;
  const c = makeCanvas(T, T);
  const x = ctx2d(c);
  const rnd = seeded(97);
  // Soft mottling first, then individual fibres.
  for (let i = 0; i < 150; i++) {
    const px = rnd() * T, py = rnd() * T, r = 14 + rnd() * 46, dark = rnd() > 0.5;
    for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) {
      if (px + ox + r < 0 || px + ox - r > T || py + oy + r < 0 || py + oy - r > T) continue;
      const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
      const rgb = dark ? "112,86,58" : "255,255,255";
      g.addColorStop(0, `rgba(${rgb},${dark ? 0.05 : 0.16})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g;
      x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
    }
  }
  x.lineCap = "round";
  for (let i = 0; i < 620; i++) {
    const px = rnd() * T, py = rnd() * T, a = rnd() * Math.PI * 2, l = 5 + rnd() * 26, b = (rnd() - 0.5) * 12;
    x.strokeStyle = rnd() > 0.45 ? `rgba(96,72,46,${0.05 + rnd() * 0.12})` : `rgba(255,255,255,${0.16 + rnd() * 0.3})`;
    x.lineWidth = 0.5 + rnd() * 0.8;
    for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) {
      x.beginPath();
      x.moveTo(px + ox, py + oy);
      x.quadraticCurveTo(px + ox + (Math.cos(a) * l) / 2 - Math.sin(a) * b, py + oy + (Math.sin(a) * l) / 2 + Math.cos(a) * b, px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l);
      x.stroke();
    }
  }
  return (fibre = c);
}

/** Fills the current clip with a tile; `size` is the tile's width in current units. */
export function fillTile(ctx: CanvasRenderingContext2D, tile: HTMLCanvasElement, w: number, h: number, size: number, alpha: number) {
  if (alpha <= 0) return;
  const p = ctx.createPattern(tile, "repeat");
  if (!p) return;
  p.setTransform(new DOMMatrix().scale(size / T));
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.fillStyle = p;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
