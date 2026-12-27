import type { Crop } from "@/lib/types";

/** Where the (rotated) source lands inside a w x h picture area. */
export function cropGeometry(sw: number, sh: number, crop: Crop, w: number, h: number) {
  const turned = crop.rotate % 2 === 1;
  const iw = turned ? sh : sw, ih = turned ? sw : sh;
  const cover = Math.max(w / iw, h / ih);
  const contain = Math.min(w / iw, h / ih);
  const s = Math.max(contain, cover * crop.zoom);
  const dw = iw * s, dh = ih * s;
  return { dw, dh, left: ((w - dw) / 2) * (1 + crop.x), top: ((h - dh) / 2) * (1 + crop.y), minZoom: contain / cover };
}

export function drawCropped(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, crop: Crop, w: number, h: number) {
  const g = cropGeometry(sw, sh, crop, w, h);
  ctx.save();
  ctx.fillStyle = "#f3efe7";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(g.left + g.dw / 2, g.top + g.dh / 2);
  ctx.rotate((crop.rotate * Math.PI) / 2);
  const turned = crop.rotate % 2 === 1;
  const dw = turned ? g.dh : g.dw, dh = turned ? g.dw : g.dh;
  ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}
