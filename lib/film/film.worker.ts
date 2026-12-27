import { developFilm, type FilmParams } from "./engine";

export interface FilmJob extends FilmParams {
  id: number;
  /** Omitted when only the sliders moved: the worker then reuses the last crop. */
  pixels?: ArrayBuffer;
  width: number;
  height: number;
  keep: boolean;
}

let kept: Uint8ClampedArray | null = null;

self.onmessage = (e: MessageEvent<FilmJob>) => {
  const { id, pixels, width, height, keep, preset, adjust } = e.data;
  try {
    let work: Uint8ClampedArray<ArrayBuffer>;
    if (keep) {
      if (pixels) kept = new Uint8ClampedArray(pixels);
      if (!kept) throw new Error("No photo loaded");
      work = new Uint8ClampedArray(kept);
    } else {
      work = new Uint8ClampedArray(pixels!);
    }
    developFilm(work, width, height, { preset, adjust });
    (self as unknown as Worker).postMessage({ id, pixels: work.buffer }, [work.buffer]);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
