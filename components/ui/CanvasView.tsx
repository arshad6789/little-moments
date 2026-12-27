"use client";
import { useEffect, useRef } from "react";

/** Copies an off-screen canvas into the page; the source stays reusable. */
export function CanvasView({ source, className, label }: { source: HTMLCanvasElement | null; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !source || !source.width) return;
    c.width = source.width;
    c.height = source.height;
    c.getContext("2d")?.drawImage(source, 0, 0);
  }, [source]);
  return <canvas ref={ref} width={1} height={1} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
