"use client";
import { Expand, Maximize, RotateCw, Undo2 } from "lucide-react";
import type { Photo } from "@/lib/types";
import { FORMATS, printLayout } from "@/lib/print/formats";
import { cropGeometry } from "@/lib/print/crop";
import { DEFAULT_CROP } from "@/lib/print/defaults";
import { Button } from "@/components/ui/Button";
import { Group, Slider } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";
import { edit } from "../useStudio";
import { MAX_ZOOM } from "../PrintStage";

const SPOTS = [["top left", -1, -1], ["top", 0, -1], ["top right", 1, -1], ["left", -1, 0], ["centre", 0, 0], ["right", 1, 0], ["bottom left", -1, 1], ["bottom", 0, 1], ["bottom right", 1, 1]] as const;

export function FormatPanel({ photo }: { photo: Photo }) {
  const { crop, format, frame } = photo.settings;
  const l = printLayout(format, frame);
  const { minZoom } = cropGeometry(photo.width, photo.height, crop, l.pw, l.ph);
  const setCrop = (c: Partial<typeof crop>) => edit((s) => ({ crop: { ...s.crop, ...c } }));
  return (
    <>
      <Group title="Instant film format">
        <div role="radiogroup" aria-label="Format" className="grid grid-cols-4 gap-1.5">
          {FORMATS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={f.id === format} title={f.note} onClick={() => edit(() => ({ format: f.id }))}
              className={cx("flex flex-col items-center justify-end gap-2 rounded-lg px-1 pb-2.5 pt-3 text-[0.95rem] leading-tight transition-colors", f.id === format ? "bg-sand font-semibold" : "hover:bg-sand/50")}>
              <svg viewBox="0 0 110 110" className="h-14 w-full" aria-hidden>
                <g transform={`translate(${55 - f.card[0] / 2} ${109 - f.card[1]})`}>
                  <rect width={f.card[0]} height={f.card[1]} rx="3" fill="#fdfcf8" stroke="#6d5545" strokeWidth="2" />
                  <rect x={(f.card[0] - f.photo[0]) / 2} y={f.top} width={f.photo[0]} height={f.photo[1]} fill="#aeb1a3" />
                </g>
              </svg>
              {f.name.replace(/^(Instax|Classic) /, "")}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[0.95rem] text-bark">{FORMATS.find((f) => f.id === format)!.card.join(" × ")} mm, the size of the real film.</p>
      </Group>

      <Group title="Position" action={<Button variant="quiet" small icon={Undo2} onClick={() => setCrop(DEFAULT_CROP)}>Reset position</Button>}>
        <Slider label="Zoom" value={Math.max(crop.zoom, minZoom)} min={Math.floor(minZoom * 100) / 100} max={MAX_ZOOM} step={0.01} initial={1} format={(v) => `${Math.round(v * 100)}%`} onChange={(zoom) => setCrop({ zoom })} />
        <div className="mt-3 flex gap-4">
          <div role="group" aria-label="Which part of the photo to keep" className="grid shrink-0 grid-cols-3 rounded-md border border-kraft/60 p-0.5">
            {SPOTS.map(([name, x, y]) => {
              const on = Math.abs(crop.x - x) < 0.02 && Math.abs(crop.y - y) < 0.02;
              return (
                <button key={name} type="button" aria-label={`Keep ${name}`} title={`Keep ${name}`} aria-pressed={on} onClick={() => setCrop({ x, y })} className="grid size-9 place-items-center rounded hover:bg-sand/60">
                  <span className={cx("rounded-full transition-[width,height]", on ? "size-3.5 bg-ink" : "size-2 bg-kraft")} />
                </button>
              );
            })}
          </div>
          <div className="grid grow content-between gap-1">
            <Button variant="quiet" small icon={Maximize} className="justify-start" onClick={() => setCrop({ zoom: 1 })}>Fill the frame</Button>
            <Button variant="quiet" small icon={Expand} className="justify-start" onClick={() => setCrop({ zoom: minZoom, x: 0, y: 0 })}>Fit whole photo</Button>
            <Button variant="quiet" small icon={RotateCw} className="justify-start" onClick={() => setCrop({ rotate: (crop.rotate + 1) % 4 })}>Rotate</Button>
          </div>
        </div>
      </Group>
    </>
  );
}
