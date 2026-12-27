"use client";
import { memo, useRef } from "react";
import { ImagePlus } from "lucide-react";
import type { Photo } from "@/lib/types";
import { ACCEPT, addFiles, addSample, usePhotos } from "@/lib/store/photos";
import { usePrint } from "@/lib/print/usePrint";
import { Button } from "@/components/ui/Button";
import { CanvasView } from "@/components/ui/CanvasView";
import { cx } from "@/lib/utils";

const Item = memo(function Item({ photo, onPick, row, current }: { photo: Photo; onPick: (p: Photo) => void; row?: boolean; current?: boolean }) {
  const { canvas } = usePrint(photo, 260);
  return (
    <button type="button" onClick={() => onPick(photo)} aria-label={`Use ${photo.name}`} title={photo.name} aria-current={current} className={cx("grid place-items-center rounded-lg", row ? "h-20 w-[4.5rem] shrink-0 p-1.5" : "h-28 p-2", current ? "bg-sand" : "hover:bg-sand/60")}>
      {canvas ? <CanvasView source={canvas} className={cx("w-full object-contain drop-shadow-sm", row ? "h-[4.25rem]" : "h-24")} /> : <span className="waiting h-20 w-14" />}
    </button>
  );
});

/** `current` turns this into a one-row strip for swapping the photo in a frame. */
export function PhotoPicker({ onPick, current, label = "Upload photos" }: { onPick: (p: Photo) => void; current?: string | null; label?: string }) {
  const row = current !== undefined;
  const input = useRef<HTMLInputElement>(null);
  const { photos, loading } = usePhotos();
  return (
    <div>
      <Button variant="outline" icon={ImagePlus} className="w-full" disabled={!!loading} onClick={() => input.current?.click()}>{loading ? `Loading ${Math.min(loading.done + 1, loading.total)} of ${loading.total}` : label}</Button>
      <input ref={input} type="file" accept={ACCEPT} multiple={!row} hidden data-testid="book-upload" onChange={async (e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; const added = await addFiles(f); if (added.length === 1 || (row && added.length)) onPick(added[0]); }} />
      {photos.length === 0 ? (
        <p className="mt-3 text-[0.95rem] text-bark">
          Prints you make in the studio appear here too. No photo handy?{" "}
          <button type="button" className="underline underline-offset-4" onClick={async () => onPick(await addSample("window"))}>Use a sample</button>
        </p>
      ) : (
        <div className={cx("mt-3", row ? "thin-scroll -mx-5 flex gap-1 overflow-x-auto px-5 pb-1" : "grid grid-cols-3 gap-1")}>{photos.map((p) => <Item key={p.id} photo={p} onPick={onPick} row={row} current={p.id === current} />)}</div>
      )}
    </div>
  );
}
