"use client";
import { memo, useEffect, useState } from "react";
import type { Doc } from "@/lib/scrapbook/types";
import { isSlot } from "@/lib/scrapbook/types";
import { renderPage, type FindPhoto } from "@/lib/scrapbook/render";
import { CanvasView } from "@/components/ui/CanvasView";
import { usePhotoFinder } from "@/components/scrapbook/usePhotoFinder";

/** Thumbnails are drawn one after another, so a long book doesn't freeze the editor. */
let line: Promise<unknown> = Promise.resolve();
export function inLine<T>(job: () => Promise<T>): Promise<T> {
  const next = line.then(job, job);
  line = next.catch(() => {});
  return next;
}

const done = new WeakMap<Doc, { key: string; canvas: HTMLCanvasElement }>();

export function usePageImage(doc: Doc, find: FindPhoto, delay = 0, scale = 0.17) {
  // Only photos on this page matter; others may change freely.
  const key = `${scale}|${JSON.stringify(doc.els.filter(isSlot).map((e) => { const p = find(e.photoId); return p && [p.id, p.rev, e.type === "photo" || e.look === "film" ? p.settings : 0]; }))}`;
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(() => done.get(doc)?.canvas ?? null);
  useEffect(() => {
    const hit = done.get(doc);
    if (hit?.key === key) return setCanvas(hit.canvas);
    let live = true;
    const t = setTimeout(() => {
      inLine(async () => {
        if (!live) return;
        const c = await renderPage(doc, find, { scale, quality: "small", keepEmpty: true });
        done.set(doc, { key, canvas: c });
        if (live) setCanvas(c);
      }).catch(() => {});
    }, delay);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, key, delay]);
  return canvas;
}

export const PageThumb = memo(function PageThumb({ doc, active }: { doc: Doc; active: boolean }) {
  const find = usePhotoFinder();
  const canvas = usePageImage(doc, find, active ? 500 : 0);
  return canvas ? <CanvasView source={canvas} className="size-full" /> : <span className="block size-full bg-leaf" />;
});
