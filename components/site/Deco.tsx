"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { decoration } from "@/lib/scrapbook/decorations";
import { ctx2d } from "@/lib/utils";

/** A scrapbook decoration used as page artwork. */
export function Deco({ kind, color = 0, className, style }: { kind: string; color?: number; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const d = decoration(kind);
  const W = d.w + 30, H = d.h + 30;
  useEffect(() => {
    const c = ref.current!;
    c.width = W * 2;
    c.height = H * 2;
    const x = ctx2d(c);
    x.scale(2, 2);
    x.translate(W / 2, H / 2);
    d.draw(x, d.w, d.h, d.colors[color]);
  }, [d, color, W, H]);
  return <canvas ref={ref} aria-hidden className={className} style={{ aspectRatio: `${W} / ${H}`, ...style }} />;
}
