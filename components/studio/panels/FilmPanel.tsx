"use client";
import { memo, useMemo } from "react";
import type { Photo } from "@/lib/types";
import { PRESETS, type FilmPreset } from "@/lib/film/presets";
import { DEFAULT_FRAME } from "@/lib/print/defaults";
import { usePrint } from "@/lib/print/usePrint";
import { applyToAll, usePhotos } from "@/lib/store/photos";
import { toast } from "@/lib/store/feedback";
import { Button } from "@/components/ui/Button";
import { CanvasView } from "@/components/ui/CanvasView";
import { Group } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";
import { edit } from "../useStudio";

const FilmChoice = memo(function FilmChoice({ photo, preset, active }: { photo: Photo; preset: FilmPreset; active: boolean }) {
  // A small square print of the person's own photo, on this film.
  const { id, rev } = photo;
  const sample = useMemo<Photo>(
    () => ({
      ...photo,
      settings: {
        ...photo.settings, format: "square", preset: preset.id, adjust: preset.adjust, crop: { zoom: 1, x: 0, y: 0, rotate: photo.settings.crop.rotate },
        frame: DEFAULT_FRAME, caption: { ...photo.settings.caption, text: "", dateOn: false },
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, rev, preset, photo.settings.crop.rotate],
  );
  const { canvas } = usePrint(sample, 240);
  return (
    <button type="button" role="radio" aria-checked={active} onClick={() => edit(() => ({ preset: preset.id, adjust: { ...preset.adjust } }))}
      className={cx("flex items-center gap-3 rounded-lg p-2 text-left transition-colors", active ? "bg-sand" : "hover:bg-sand/50")}>
      <span className="block h-[4.75rem] w-16 shrink-0">{canvas ? <CanvasView source={canvas} className="size-full object-contain drop-shadow-sm" /> : <span className="waiting block size-full" />}</span>
      <span><span className="block font-semibold leading-tight">{preset.name}</span><span className="text-[0.95rem] leading-tight text-bark">{preset.note}</span></span>
    </button>
  );
});

export function FilmPanel({ photo }: { photo: Photo }) {
  const count = usePhotos((s) => s.photos.length);
  return (
    <Group title="Film">
      <div role="radiogroup" aria-label="Film" className="grid gap-1">
        {PRESETS.map((p) => <FilmChoice key={p.id} photo={photo} preset={p} active={photo.settings.preset === p.id} />)}
      </div>
      {count > 1 && (
        <Button variant="outline" small className="mt-4 w-full" onClick={() => { applyToAll(photo.settings); toast(`Film, format and frame copied to all ${count} photos`); }}>Use this look on all photos</Button>
      )}
    </Group>
  );
}
