import { developFilm, type FilmParams } from "./engine";
import type { FilmJob } from "./film.worker";

function spawn(): Worker | null {
  try {
    return new Worker(new URL("./film.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
}

let shared: Worker | null | undefined;
let nextId = 1;
const waiting = new Map<number, { resolve: (d: ImageData) => void; reject: (e: Error) => void; w: number; h: number }>();

function failAll() {
  waiting.forEach((j) => j.reject(new Error("The photo could not be developed. Try again, or use a smaller size.")));
  waiting.clear();
  shared = undefined;
}

/** One-off development, used for thumbnails, page artwork and exports. */
export function develop(img: ImageData, params: FilmParams): Promise<ImageData> {
  if (shared === undefined) {
    shared = spawn();
    if (shared) {
      shared.onmessage = (e: MessageEvent<{ id: number; pixels?: ArrayBuffer; error?: string }>) => {
        const job = waiting.get(e.data.id);
        if (!job) return;
        waiting.delete(e.data.id);
        if (e.data.pixels) job.resolve(new ImageData(new Uint8ClampedArray(e.data.pixels), job.w, job.h));
        else job.reject(new Error(e.data.error));
      };
      shared.onerror = failAll;
    }
  }
  if (!shared) {
    developFilm(img.data, img.width, img.height, params);
    return Promise.resolve(img);
  }
  const id = nextId++;
  const job: FilmJob = { id, pixels: img.data.buffer as ArrayBuffer, width: img.width, height: img.height, keep: false, ...params };
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject, w: img.width, h: img.height });
    shared!.postMessage(job, [job.pixels!]);
  });
}

/**
 * Live preview channel. While a frame is being developed, newer slider values
 * simply replace the queued ones, so dragging never builds up a backlog.
 */
export class LiveFilm {
  private worker = spawn();
  private busy = false;
  private image: ImageData | null = null;
  private fresh = false;
  private params: FilmParams | null = null;
  private dirty = false;
  private w = 0;
  private h = 0;

  constructor(private onFrame: (d: ImageData) => void) {
    if (this.worker) {
      this.worker.onmessage = (e: MessageEvent<{ pixels?: ArrayBuffer }>) => {
        this.busy = false;
        if (e.data.pixels && e.data.pixels.byteLength === this.w * this.h * 4)
          this.onFrame(new ImageData(new Uint8ClampedArray(e.data.pixels), this.w, this.h));
        this.pump();
      };
    }
  }

  setImage(img: ImageData) {
    this.image = img;
    this.fresh = true;
    this.dirty = true;
    this.pump();
  }

  setParams(p: FilmParams) {
    this.params = p;
    this.dirty = true;
    this.pump();
  }

  private pump() {
    if (this.busy || !this.dirty || !this.params || !this.image) return;
    this.dirty = false;
    const img = this.image;
    this.w = img.width;
    this.h = img.height;
    if (!this.worker) {
      const copy = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height);
      developFilm(copy.data, copy.width, copy.height, this.params);
      this.onFrame(copy);
      return;
    }
    this.busy = true;
    const pixels = this.fresh ? (img.data.slice().buffer as ArrayBuffer) : undefined;
    this.fresh = false;
    const job: FilmJob = { id: 0, pixels, width: img.width, height: img.height, keep: true, ...this.params };
    this.worker.postMessage(job, pixels ? [pixels] : []);
  }

  dispose() {
    this.worker?.terminate();
    this.onFrame = () => {};
  }
}
