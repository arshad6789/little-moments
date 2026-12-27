"use client";
import { RotateCcw } from "lucide-react";
import type { Photo } from "@/lib/types";
import { ADJUSTMENTS, presetById } from "@/lib/film/presets";
import { Button } from "@/components/ui/Button";
import { Group, Slider } from "@/components/ui/Controls";
import { edit } from "../useStudio";

export function AdjustPanel({ photo }: { photo: Photo }) {
  const { adjust, preset } = photo.settings;
  const base = presetById(preset);
  const changed = ADJUSTMENTS.some((a) => adjust[a.key] !== base.adjust[a.key]);
  return (
    <Group title="Adjustments" action={<Button variant="quiet" small icon={RotateCcw} disabled={!changed} onClick={() => edit(() => ({ adjust: { ...base.adjust } }))}>Reset all</Button>}>
      <p className="-mt-2 mb-3 text-[0.95rem] text-bark">Starting from {base.name}.</p>
      <div className="grid gap-2.5">
        {ADJUSTMENTS.map((a) => (
          <Slider key={a.key} label={a.label} tip={a.tip} min={a.min} max={100} value={adjust[a.key]} initial={base.adjust[a.key]} onChange={(v) => edit((s) => ({ adjust: { ...s.adjust, [a.key]: v } }))} />
        ))}
      </div>
    </Group>
  );
}
