"use client";
import { useEffect, useState } from "react";
import type { Photo } from "@/lib/types";
import { cachedPrint } from "./make";

/** The finished print for a photo; keeps showing the last one while a new one is made. */
export function usePrint(photo: Photo | null | undefined, edge: number, { shadow = false, delay = 0 } = {}) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!photo) return;
    let live = true;
    const t = setTimeout(() => {
      cachedPrint(photo, edge, shadow).then(
        (c) => { if (live) { setCanvas(c); setError(false); } },
        () => live && setError(true),
      );
    }, delay);
    return () => { live = false; clearTimeout(t); };
  }, [photo, edge, shadow, delay]);
  return { canvas: photo ? canvas : null, error };
}
