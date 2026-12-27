"use client";
import { useMemo, type CSSProperties } from "react";
import type { Photo } from "@/lib/types";
import { printLayout } from "@/lib/print/formats";
import { SHADOW_PAD } from "@/lib/print/render";
import { usePrint } from "@/lib/print/usePrint";
import { CanvasView } from "@/components/ui/CanvasView";
import { useInView } from "@/components/ui/useInView";

/**
 * A print made live by the same engine as the studio. The card shows at once
 * and the picture develops into it.
 */
export function SamplePrint({ photo, edge = 760, className, style, label, wait = 0, develop = true }: { photo: Photo; edge?: number; className?: string; style?: CSSProperties; label: string; wait?: number; develop?: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const { canvas } = usePrint(seen ? photo : null, edge, { shadow: true });
  const box = useMemo(() => {
    const l = printLayout(photo.settings.format, photo.settings.frame);
    const W = l.w + SHADOW_PAD * 2, H = l.h + SHADOW_PAD * 2;
    const pct = (v: number, of: number) => `${(v / of) * 100}%`;
    return {
      ratio: `${W} / ${H}`,
      card: { left: pct(SHADOW_PAD, W), top: pct(SHADOW_PAD, H), width: pct(l.w, W), height: pct(l.h, H) },
      pic: { left: pct(SHADOW_PAD + l.px, W), top: pct(SHADOW_PAD + l.py, H), width: pct(l.pw, W), height: pct(l.ph, H) },
    };
  }, [photo.settings.format, photo.settings.frame]);
  return (
    <div ref={ref} className={className} style={{ ...style, aspectRatio: box.ratio }}>
      <div className="relative size-full">
        {!canvas && <div className="absolute rounded-[2px] bg-[#fbfaf6] shadow-card" style={box.card} />}
        {canvas && <CanvasView source={canvas} label={label} className="absolute inset-0 size-full" />}
        {(!canvas || develop) && (
          <div aria-hidden className={canvas ? "developing absolute" : "waiting absolute"} style={{ ...box.pic, animationDelay: `${wait}ms` }} />
        )}
      </div>
    </div>
  );
}
