"use client";
import { memo, useEffect, useState } from "react";
import { pageFromStyle, type PageStyle } from "@/lib/book/styles";
import { withSamples } from "@/lib/book/samples";
import { renderPage } from "@/lib/scrapbook/render";
import { CanvasView } from "@/components/ui/CanvasView";
import { useInView } from "@/components/ui/useInView";
import { inLine } from "./PageThumb";

const cache = new Map<string, Promise<HTMLCanvasElement>>();
/** A style filled with sample photos, drawn by the real page renderer. */
export function stylePreview(s: PageStyle, index: number, scale = 0.27) {
  const key = `${s.id}@${scale}`;
  let job = cache.get(key);
  if (!job) {
    job = inLine(() => { const { doc, find } = withSamples(pageFromStyle(s), index); return renderPage(doc, find, { scale, quality: "preview" }); });
    job.catch(() => cache.delete(key));
    cache.set(key, job);
  }
  return job;
}

export const StylePreview = memo(function StylePreview({ style, index, scale, className }: { style: PageStyle; index: number; scale?: number; className?: string }) {
  const [ref, seen] = useInView<HTMLSpanElement>();
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!seen) return;
    let live = true;
    stylePreview(style, index, scale).then((c) => live && setCanvas(c), () => {});
    return () => { live = false; };
  }, [seen, style, index, scale]);
  return <span ref={ref} className={`block aspect-[1200/1697] overflow-hidden bg-sand/60 ${className ?? ""}`}>{canvas && <CanvasView source={canvas} className="size-full" />}</span>;
});
