"use client";
import { memo, useEffect, useRef } from "react";
import { DECORATION_GROUPS, DECORATIONS, type Decoration } from "@/lib/scrapbook/decorations";
import { Group } from "@/components/ui/Controls";
import { ctx2d } from "@/lib/utils";
import { loadFont } from "@/lib/print/fonts";
import { addSticker } from "./actions";

const Sticker = memo(function Sticker({ d }: { d: Decoration }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = () => {
      const c = ref.current;
      if (!c) return;
      c.width = 208; c.height = 144;
      const x = ctx2d(c);
      const s = Math.min(176 / d.w, 120 / d.h, 1.1);
      x.translate(104, 70);
      x.scale(s, s);
      d.draw(x, d.w, d.h, d.colors[0] === "#fdfaf3" ? d.colors[1] : d.colors[0], d.label);
    };
    paint();
    if (d.label || d.kind === "quote") Promise.all((["caveat", "caslon", "poppins", "anton", "abril"] as const).map(loadFont)).then(paint);
  }, [d]);
  return (
    <button type="button" onClick={() => addSticker(d.kind)} aria-label={`Add ${d.name.toLowerCase()}`} title={d.name} className="rounded-lg p-1 hover:bg-sand/70">
      <canvas ref={ref} width={208} height={144} className="mx-auto w-full max-w-26" aria-hidden />
    </button>
  );
});

export function StickerPanel() {
  return DECORATION_GROUPS.map((g) => (
    <Group key={g} title={g}>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-paper/70 p-1">{DECORATIONS.filter((d) => d.group === g).map((d) => <Sticker key={d.kind} d={d} />)}</div>
    </Group>
  ));
}
