import type { Photo } from "@/lib/types";
import { idbDelete, idbGet, idbSet } from "@/lib/store/idb";
import { ctx2d, makeCanvas } from "@/lib/utils";

/** Largest edge kept for on-screen editing. Exports go back to the original file. */
const PREVIEW_EDGE = 1600;
const KEEP_PREVIEWS = 8;
/** Page thumbnails use a much smaller copy, so a book with a hundred photos stays light. */
const SMALL_EDGE = 640;
const KEEP_SMALL = 40;

const blobs = new Map<string, Blob>();
const previews = new Map<string, Promise<HTMLCanvasElement>>();
const smalls = new Map<string, Promise<HTMLCanvasElement>>();
const smallKey = (id: string) => `${id}:small`;

/** Originals are decoded two at a time: each can need 50 MB or more while open. */
let decoding = 0;
const queue: (() => void)[] = [];
async function inTurn<T>(job: () => Promise<T>) {
  if (decoding >= 2) await new Promise<void>((r) => queue.push(r));
  decoding++;
  try {
    return await job();
  } finally {
    decoding--;
    queue.shift()?.();
  }
}

/** Returns false when the browser refused to store the file (full or private mode). */
export async function putFile(id: string, file: Blob) {
  blobs.set(id, file);
  previews.delete(id);
  smalls.delete(id);
  blobs.delete(smallKey(id));
  idbDelete("files", smallKey(id)).catch(() => {});
  try {
    await idbSet("files", id, file);
    return true;
  } catch {
    return false;
  }
}

export function dropFile(id: string) {
  for (const k of [id, smallKey(id)]) {
    blobs.delete(k);
    idbDelete("files", k).catch(() => {});
  }
  previews.delete(id);
  smalls.delete(id);
}

async function getBlob(photo: Photo): Promise<Blob> {
  const held = blobs.get(photo.id);
  if (held) return held;
  if (photo.src) {
    const res = await fetch(photo.src);
    if (!res.ok) throw new Error("The sample photo could not be loaded. Check your connection.");
    return res.blob();
  }
  const saved = await idbGet<Blob>("files", photo.id);
  if (!saved) throw new Error(`"${photo.name}" is no longer stored in this browser. Remove it and upload it again.`);
  return saved;
}

export interface Decoded {
  image: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

/** Decodes with EXIF rotation applied. */
export async function decode(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const b = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return { image: b, width: b.width, height: b.height, close: () => b.close() };
    } catch {
      /* older browsers: fall through to an <img> */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function shrink(src: CanvasImageSource, w: number, h: number, edge: number) {
  const s = Math.min(1, edge / Math.max(w, h));
  const c = makeCanvas(w * s, h * s);
  const x = ctx2d(c);
  x.imageSmoothingQuality = "high";
  x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export function getPreview(photo: Photo): Promise<HTMLCanvasElement> {
  const hit = previews.get(photo.id);
  if (hit) {
    previews.delete(photo.id);
    previews.set(photo.id, hit);
    return hit;
  }
  const job = inTurn(async () => {
    const d = await decode(await getBlob(photo));
    const c = shrink(d.image, d.width, d.height, PREVIEW_EDGE);
    d.close();
    return c;
  });
  job.catch(() => previews.delete(photo.id));
  previews.set(photo.id, job);
  // Never evict bundled samples mid-page; they are small.
  const own = [...previews.keys()].filter((k) => !k.startsWith("sample-"));
  if (own.length > KEEP_PREVIEWS) previews.delete(own[0]);
  return job;
}

export const getOriginal = async (photo: Photo) => decode(await getBlob(photo));

/** Keeps a small JPEG beside the original. Called on upload, while the photo is already decoded. */
export async function saveSmall(id: string, src: CanvasImageSource, w: number, h: number) {
  const c = shrink(src, w, h, SMALL_EDGE);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.86));
  if (blob) {
    blobs.set(smallKey(id), blob);
    idbSet("files", smallKey(id), blob).catch(() => {});
  }
  return c;
}

export function getSmall(photo: Photo): Promise<HTMLCanvasElement> {
  if (photo.src) return getPreview(photo);
  const hit = smalls.get(photo.id);
  if (hit) {
    smalls.delete(photo.id);
    smalls.set(photo.id, hit);
    return hit;
  }
  const job = (async () => {
    const blob = blobs.get(smallKey(photo.id)) ?? (await idbGet<Blob>("files", smallKey(photo.id)).catch(() => undefined));
    if (blob) {
      blobs.set(smallKey(photo.id), blob);
      const d = await decode(blob);
      const c = shrink(d.image, d.width, d.height, SMALL_EDGE);
      d.close();
      return c;
    }
    const p = await getPreview(photo);
    return saveSmall(photo.id, p, p.width, p.height);
  })();
  job.catch(() => smalls.delete(photo.id));
  smalls.set(photo.id, job);
  if (smalls.size > KEEP_SMALL) smalls.delete(smalls.keys().next().value!);
  return job;
}

export type Quality = "small" | "preview" | "full";
