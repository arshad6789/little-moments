export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Small deterministic random generator, so textures look the same in preview and export. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function ctx2d(c: HTMLCanvasElement, read = false) {
  const x = c.getContext("2d", { willReadFrequently: read });
  if (!x) throw new Error("This device ran out of memory for images. Close other tabs and try again.");
  return x;
}

/** iOS keeps canvas memory until the size is zeroed. */
export function freeCanvas(c: HTMLCanvasElement) {
  c.width = 0;
  c.height = 0;
}
