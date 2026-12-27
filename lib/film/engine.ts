/**
 * Instant-film simulation. Pure functions over pixel arrays, so the same code
 * runs in a Web Worker, on the main thread, and at preview or export size.
 * Every spatial effect is measured relative to the image size, which is what
 * keeps the export looking like the preview.
 */
import type { Adjustments, PresetId } from "@/lib/types";
import { presetById } from "./presets";
import { clamp, seeded } from "@/lib/utils";

const GRAIN_N = 512;
let grainTile: Float32Array | null = null;

function getGrain() {
  if (grainTile) return grainTile;
  const n = GRAIN_N;
  const rnd = seeded(7);
  const raw = new Float32Array(n * n);
  for (let i = 0; i < raw.length; i++) raw[i] = rnd() + rnd() + rnd() - 1.5;
  // A light wrap-around blur clumps single pixels into dye clouds.
  const out = new Float32Array(n * n);
  let sum = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const l = (x + n - 1) % n, r = (x + 1) % n, u = ((y + n - 1) % n) * n, d = ((y + 1) % n) * n, c = y * n;
      const v = raw[c + x] * 0.4 + (raw[c + l] + raw[c + r] + raw[u + x] + raw[d + x]) * 0.15;
      out[c + x] = v;
      sum += v * v;
    }
  }
  const k = 1 / Math.sqrt(sum / out.length);
  for (let i = 0; i < out.length; i++) out[i] *= k;
  return (grainTile = out);
}

/** Box blur with a fractional radius, one direction. */
function boxPass(src: Float32Array, dst: Float32Array, w: number, h: number, r: number, horizontal: boolean) {
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const step = horizontal ? 1 : w;
  const n = Math.floor(r);
  const f = r - n;
  const norm = 1 / (2 * r + 1);
  for (let l = 0; l < lines; l++) {
    const o = horizontal ? l * w : l;
    const at = (i: number) => src[o + (i < 0 ? 0 : i >= len ? len - 1 : i) * step];
    let sum = 0;
    for (let i = -n; i <= n; i++) sum += at(i);
    for (let i = 0; i < len; i++) {
      dst[o + i * step] = (sum + f * (at(i - n - 1) + at(i + n + 1))) * norm;
      sum += at(i + n + 1) - at(i - n);
    }
  }
}

function blur(a: Float32Array, w: number, h: number, r: number, passes: number) {
  const t = new Float32Array(a.length);
  for (let i = 0; i < passes; i++) {
    boxPass(a, t, w, h, r, true);
    boxPass(t, a, w, h, r, false);
  }
  return a;
}

/** Exposure, temperature, brightness, contrast and fade collapse into one curve per channel. */
function toneCurve(a: Adjustments, channel: 0 | 1 | 2) {
  const lut = new Float32Array(256);
  const ev = (a.exposure / 100) * 1.6;
  const t = a.temperature / 100;
  const gain = channel === 0 ? 1 + 0.17 * t : channel === 1 ? 1 + 0.025 * t : 1 - 0.2 * t;
  const gamma = Math.pow(2, -(a.brightness / 100) * 0.9);
  const c = a.contrast / 100;
  const f = a.fade / 100;
  const knee = 0.86;
  for (let i = 0; i < 256; i++) {
    let v = Math.pow(Math.pow(i / 255, 2.2) * Math.pow(2, ev), 1 / 2.2) * gain;
    // Highlights roll off softly instead of clipping.
    if (v > knee) v = knee + (1 - knee) * (1 - Math.exp(-(v - knee) / (1 - knee)));
    v = Math.pow(clamp(v, 0, 1), gamma);
    if (c >= 0) {
      const s = v * v * (3 - 2 * v);
      v += (s - v) * c * 1.3;
    } else {
      v = 0.5 + (v - 0.5) * (1 + c * 0.7);
    }
    v = v * (1 - f * 0.32) + f * 0.25;
    lut[i] = clamp(v, 0, 1);
  }
  return lut;
}

const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface FilmParams {
  preset: PresetId;
  adjust: Adjustments;
}

export function developFilm(d: Uint8ClampedArray, w: number, h: number, { preset, adjust: a }: FilmParams) {
  const { look } = presetById(preset);
  const size = Math.max(w, h);
  const lr = toneCurve(a, 0), lg = toneCurve(a, 1), lb = toneCurve(a, 2);
  const m = look.matrix;
  const sat = 1 + a.saturation / 100;
  const [sr, sg, sb] = look.shadowTint;
  const [hr, hg, hb] = look.highlightTint;

  // Detail layer: luminance minus its local average, scaled up or down.
  const detail = (a.sharpness / 100) * 1.8 - look.softness * (1 - Math.max(0, a.sharpness) / 100);
  let soft: Float32Array | null = null;
  if (Math.abs(detail) > 0.02) {
    soft = new Float32Array(w * h);
    for (let i = 0, p = 0; i < soft.length; i++, p += 4) soft[i] = d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114;
    blur(soft, w, h, Math.max(0.35, (size / 900) * 0.9), 2);
  }

  // Bloom is computed on a tiny copy: it is blurry by nature.
  const ds = Math.max(1, Math.round(size / 150));
  const bw = Math.ceil(w / ds), bh = Math.ceil(h / ds);
  const glow = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const p = (Math.min(h - 1, y * ds + (ds >> 1)) * w + Math.min(w - 1, x * ds + (ds >> 1))) * 4;
      const l = (d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114) / 255;
      glow[y * bw + x] = Math.max(0, l - 0.62) * 2.6;
    }
  }
  blur(glow, bw, bh, 3.4, 3);

  const grain = getGrain();
  const G = GRAIN_N - 1;
  const gs = 1000 / size;
  const gAmp = (a.grain / 100) * 0.085;
  const vig = (a.vignette / 100) * 0.72;
  const cxp = w / 2, cyp = h / 2, invR = 1 / (cxp * cxp + cyp * cyp);

  for (let y = 0; y < h; y++) {
    const by = clamp(y / ds - 0.5, 0, bh - 1), by0 = by | 0, by1 = Math.min(bh - 1, by0 + 1), bfy = by - by0;
    const gy = y * gs, gy0 = gy | 0, gfy = gy - gy0;
    const ga = (gy0 & G) * GRAIN_N, gb = ((gy0 + 1) & G) * GRAIN_N;
    const my = ((y / size) * 9) | 0, mfy = (y / size) * 9 - my;
    const dy2 = (y - cyp) * (y - cyp);
    for (let x = 0; x < w; x++) {
      const i = y * w + x, p = i * 4;
      const r0 = lr[d[p]], g0 = lg[d[p + 1]], b0 = lb[d[p + 2]];
      let r = m[0] * r0 + m[1] * g0 + m[2] * b0;
      let g = m[3] * r0 + m[4] * g0 + m[5] * b0;
      let b = m[6] * r0 + m[7] * g0 + m[8] * b0;

      if (soft) {
        const k = ((d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114 - soft[i]) / 255) * detail;
        r += k; g += k; b += k;
      }

      let l = r * 0.299 + g * 0.587 + b * 0.114;
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;

      const lo = (1 - l) * (1 - l), hi = l * l;
      r += sr * lo + hr * hi;
      g += sg * lo + hg * hi;
      b += sb * lo + hb * hi;

      const bx = clamp(x / ds - 0.5, 0, bw - 1), bx0 = bx | 0, bx1 = bx0 + 1 < bw ? bx0 + 1 : bx0, bfx = bx - bx0;
      const gl =
        ((glow[by0 * bw + bx0] * (1 - bfx) + glow[by0 * bw + bx1] * bfx) * (1 - bfy) +
          (glow[by1 * bw + bx0] * (1 - bfx) + glow[by1 * bw + bx1] * bfx) * bfy) * look.bloom;
      r += gl * (1 - r);
      g += gl * 0.94 * (1 - g);
      b += gl * 0.84 * (1 - b);

      const dist = ((x - cxp) * (x - cxp) + dy2) * invR;
      let light = 1 - vig * smooth(0.18, 1.05, dist);
      if (look.flash) light *= 1 + look.flash * (0.28 - smooth(0, 0.9, dist) * 0.7);

      // Uneven chemistry: faint, slow density drift across the print.
      const mx = ((x / size) * 9) | 0, mfx = (x / size) * 9 - mx;
      const ux = mfx * mfx * (3 - 2 * mfx), uy = mfy * mfy * (3 - 2 * mfy);
      const q = my * GRAIN_N + mx;
      light *= 1 + 0.009 * ((grain[q] * (1 - ux) + grain[q + 1] * ux) * (1 - uy) + (grain[q + GRAIN_N] * (1 - ux) + grain[q + GRAIN_N + 1] * ux) * uy);
      r *= light; g *= light; b *= light;

      if (gAmp) {
        l = r * 0.299 + g * 0.587 + b * 0.114;
        const gx = x * gs, gx0 = gx | 0, gfx = gx - gx0;
        const a0 = gx0 & G, a1 = (gx0 + 1) & G;
        const n1 = (grain[ga + a0] * (1 - gfx) + grain[ga + a1] * gfx) * (1 - gfy) + (grain[gb + a0] * (1 - gfx) + grain[gb + a1] * gfx) * gfy;
        const n2 = grain[((((gy0 >> 1) + 211) & G) * GRAIN_N) + (((gx0 >> 1) + 97) & G)];
        const amp = gAmp * (0.35 + 2.6 * Math.max(0, l * (1 - l)));
        const n = (n1 * 0.85 + n2 * 0.35) * amp;
        r += n + n2 * amp * 0.12;
        g += n;
        b += n - n2 * amp * 0.16;
      }
      d[p] = r * 255;
      d[p + 1] = g * 255;
      d[p + 2] = b * 255;
      d[p + 3] = 255;
    }
  }
}
