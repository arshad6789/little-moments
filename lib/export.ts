import { zipSync } from "fflate";
import type { Photo } from "@/lib/types";
import { printLayout } from "@/lib/print/formats";
import { makePrint } from "@/lib/print/make";
import { SHADOW_PAD } from "@/lib/print/render";
import { freeCanvas } from "@/lib/utils";

export const PRINT_SIZES = [
  { id: "standard", name: "Standard", edge: 2048, note: "Sharing and digital scrapbooks" },
  { id: "high", name: "High", edge: 3072, note: "Printing at home or in a shop" },
  { id: "max", name: "Maximum", edge: 4096, note: "Largest file, slowest on phones" },
] as const;
export type PrintSizeId = (typeof PRINT_SIZES)[number]["id"];

export function canvasToPng(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("The image was too large for this device. Choose a smaller size and try again."))), "image/png"),
  );
}

let crcTable: Uint32Array | null = null;
function crc32(b: Uint8Array) {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  let c = 0xffffffff;
  for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Records the physical size in the PNG, so print software opens it at true film size. */
export async function withPhysicalSize(png: Blob, pxPerMm: number) {
  const chunk = new Uint8Array(21);
  const v = new DataView(chunk.buffer);
  v.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4); // "pHYs"
  v.setUint32(8, Math.round(pxPerMm * 1000));
  v.setUint32(12, Math.round(pxPerMm * 1000));
  chunk[16] = 1;
  v.setUint32(17, crc32(chunk.subarray(4, 17)));
  // Signature (8 bytes) + IHDR (25 bytes), then our chunk.
  return new Blob([png.slice(0, 33), chunk, png.slice(33)], { type: "image/png" });
}

/** iPhones refuse canvases above about 16.7 million pixels, so the longest edge gives way. */
const MAX_PIXELS = 16_000_000;
export function safeEdge(l: { w: number; h: number }, edge: number, shadow: boolean) {
  const pad = shadow ? SHADOW_PAD * 2 : 0;
  const long = Math.max(l.w, l.h);
  return Math.min(edge, long * Math.sqrt(MAX_PIXELS / ((l.w + pad) * (l.h + pad))));
}

export async function exportPrint(photo: Photo, edge: number, shadow: boolean) {
  const { canvas, pxPerMm } = await makePrint(photo, { edge: safeEdge(printLayout(photo.settings.format, photo.settings.frame), edge, shadow), shadow, quality: "full" });
  const size = { width: canvas.width, height: canvas.height };
  const png = await canvasToPng(canvas);
  freeCanvas(canvas);
  return { blob: await withPhysicalSize(png, pxPerMm), ...size };
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari still reads the URL for a while after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** True where the system share sheet accepts images (this is how iPhones save to Photos). */
export function canShare(blob: Blob, name: string) {
  try {
    return !!navigator.canShare?.({ files: [new File([blob], name, { type: blob.type })] });
  } catch {
    return false;
  }
}

export async function shareBlob(blob: Blob, name: string) {
  try {
    await navigator.share({ files: [new File([blob], name, { type: blob.type })] });
    return true;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return false;
    throw e;
  }
}

export async function zipFiles(files: { name: string; blob: Blob }[]) {
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.name] = new Uint8Array(await f.blob.arrayBuffer());
  // PNGs are already compressed, so store them as they are.
  return new Blob([zipSync(entries, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: "application/zip" });
}

export const fileSlug = (s: string) =>
  s.normalize("NFKD").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0, 48);

export const formatBytes = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);
