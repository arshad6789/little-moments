"use client";
import { useEffect, useState } from "react";
import type { Photo } from "@/lib/types";
import { samplePhoto } from "@/lib/print/defaults";
import { renderPage } from "@/lib/scrapbook/render";
import { docFromTemplate, type Template } from "@/lib/scrapbook/templates";
import { PAGE_SIZES } from "@/lib/scrapbook/types";
import { CanvasView } from "@/components/ui/CanvasView";
import { useInView } from "@/components/ui/useInView";

const cache = new Map<string, Promise<HTMLCanvasElement>>();

/** Renders the template with sample photos through the same code as a real download. */
function preview(t: Template) {
  let job = cache.get(t.id);
  if (!job) {
    const doc = docFromTemplate(t);
    const photos = new Map<string, Photo>();
    let i = 0;
    doc.els = doc.els.map((e) => {
      if (e.type !== "photo") return e;
      const [id, preset] = t.samples[i++ % t.samples.length];
      const key = `${id}-${i}`;
      photos.set(key, samplePhoto(id, { preset, format: e.format }));
      return { ...e, photoId: key };
    });
    job = renderPage(doc, (id) => (id ? photos.get(id) : undefined), { scale: 0.62, quality: "preview" });
    job.catch(() => cache.delete(t.id));
    cache.set(t.id, job);
  }
  return job;
}

export function TemplatePreview({ template: t, className }: { template: Template; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!seen) return;
    let live = true;
    preview(t).then((c) => live && setCanvas(c), () => {});
    return () => { live = false; };
  }, [seen, t]);
  const p = PAGE_SIZES[t.size];
  return (
    <div ref={ref} className={`overflow-hidden rounded-[2px] bg-leaf shadow-[0_2px_3px_rgb(62_42_24/0.2),0_14px_30px_-12px_rgb(62_42_24/0.4)] ${className ?? ""}`} style={{ aspectRatio: `${p.w} / ${p.h}` }}>
      {canvas && <CanvasView source={canvas} label={`${t.name} template`} className="size-full" />}
    </div>
  );
}
