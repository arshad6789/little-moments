"use client";
import { memo, useRef } from "react";
import { Plus } from "lucide-react";
import type { Photo } from "@/lib/types";
import { ACCEPT, addFiles, setActive, usePhotos } from "@/lib/store/photos";
import { usePrint } from "@/lib/print/usePrint";
import { CanvasView } from "@/components/ui/CanvasView";
import { cx } from "@/lib/utils";

const Thumb = memo(function Thumb({ photo, active }: { photo: Photo; active: boolean }) {
  const { canvas, error } = usePrint(photo, 200, { delay: active ? 450 : 0 });
  return (
    <button type="button" aria-label={`Edit ${photo.name}`} aria-current={active} title={photo.name} onClick={() => setActive(photo.id)}
      className={cx("grid size-13 shrink-0 grid-rows-[100%] place-items-center overflow-hidden rounded-md p-1 transition-colors lg:size-[4.5rem]", active ? "bg-leaf shadow-card" : "hover:bg-leaf/50")}>
      {canvas ? <CanvasView source={canvas} className="size-full object-contain drop-shadow-sm" /> : <span className={cx("h-full w-3/4 rounded-[2px]", error ? "bg-blush" : "waiting")} />}
    </button>
  );
});

export function PhotoStrip() {
  const { photos, activeId, loading } = usePhotos();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="no-scroll flex shrink-0 gap-1 overflow-auto border-b border-kraft/40 bg-paper/70 p-1.5 lg:w-[5.75rem] lg:flex-col lg:items-center lg:border-b-0 lg:border-r lg:py-3">
      <button type="button" aria-label="Add photos" title="Add photos" disabled={!!loading} onClick={() => input.current?.click()}
        className="grid size-13 shrink-0 place-items-center rounded-md border border-dashed border-bark/60 text-bark hover:bg-leaf/60 lg:size-[4.5rem]">
        {loading ? <span role="status" className="text-sm tabular-nums">{loading.done}/{loading.total}</span> : <Plus aria-hidden />}
      </button>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden data-testid="upload" onChange={(e) => { if (e.target.files) addFiles([...e.target.files]); e.target.value = ""; }} />
      {photos.map((p) => <Thumb key={p.id} photo={p} active={p.id === activeId} />)}
    </div>
  );
}
