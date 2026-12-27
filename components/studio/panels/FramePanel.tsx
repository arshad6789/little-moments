"use client";
import { RotateCcw } from "lucide-react";
import type { FrameColor, FrameSettings, Photo } from "@/lib/types";
import { DEFAULT_FRAME } from "@/lib/print/defaults";
import { FRAME_COLORS } from "@/lib/print/render";
import { Button } from "@/components/ui/Button";
import { Group, Slider, Swatches } from "@/components/ui/Controls";
import { edit } from "../useStudio";

const COLORS = Object.entries(FRAME_COLORS).map(([id, c]) => ({ id: id as FrameColor, value: c.base, name: c.name }));
const pct = (v: number) => `${Math.round(v * 100)}%`;

export function FramePanel({ photo }: { photo: Photo }) {
  const f = photo.settings.frame;
  const set = (p: Partial<FrameSettings>) => edit((s) => ({ frame: { ...s.frame, ...p } }));
  return (
    <>
      <Group title="Card" action={<Button variant="quiet" small icon={RotateCcw} onClick={() => set(DEFAULT_FRAME)}>Reset frame</Button>}>
        <div className="mb-4 flex items-center gap-3">
          <Swatches large label="Frame colour" value={FRAME_COLORS[f.color].base} options={COLORS} onChange={(v) => set({ color: COLORS.find((c) => c.value === v)!.id })} />
          <span className="text-bark">{FRAME_COLORS[f.color].name}</span>
        </div>
        <div className="grid gap-2.5">
          <Slider label="Border thickness" tip="100% matches the real film" value={f.thickness} min={0.5} max={2} step={0.05} initial={1} format={pct} onChange={(v) => set({ thickness: v })} />
          <Slider label="Bottom border" tip="100% matches the real film" value={f.bottom} min={0.4} max={1.7} step={0.05} initial={1} format={pct} onChange={(v) => set({ bottom: v })} />
          <Slider label="Corner radius" value={f.radius} min={0} max={6} step={0.1} initial={DEFAULT_FRAME.radius} format={(v) => `${v.toFixed(1)}`} onChange={(v) => set({ radius: v })} />
        </div>
      </Group>
      <Group title="Paper">
        <div className="grid gap-2.5">
          <Slider label="Paper texture" tip="Visible fibres in the card" value={f.texture} min={0} max={100} initial={DEFAULT_FRAME.texture} onChange={(v) => set({ texture: v })} />
          <Slider label="Paper grain" tip="Fine speckle in the card" value={f.grain} min={0} max={100} initial={DEFAULT_FRAME.grain} onChange={(v) => set({ grain: v })} />
          <Slider label="Shadow" value={f.shadow} min={0} max={100} initial={DEFAULT_FRAME.shadow} onChange={(v) => set({ shadow: v })} />
        </div>
      </Group>
    </>
  );
}
