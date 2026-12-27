"use client";
import { memo, useRef } from "react";
import { ImagePlus } from "lucide-react";
import type { Photo } from "@/lib/types";
import { ACCEPT, addFiles, addSample, usePhotos } from "@/lib/store/photos";
import { usePrint } from "@/lib/print/usePrint";
import { Button } from "@/components/ui/Button";
import { CanvasView } from "@/components/ui/CanvasView";

const Item = memo(function Item({ photo, onPick }: { photo: Photo; onPick: (p: Photo) => void }) {
  const { canvas } = usePrint(photo, 260);
  return (
    <button type="button" onClick={() => onPick(photo)} aria-label={`Use ${photo.name}`} title={photo.name} className="grid h-28 place-items-center rounded-lg p-2 hover:bg-sand/60">
      {canvas ? <CanvasView source={canvas} className="h-24 w-full object-contain drop-shadow-sm" /> : <span className="waiting h-20 w-14" />}
    </button>
  );
});

export function PhotoPicker({ onPick }: { onPick: (p: Photo) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const { photos, loading } = usePhotos();
  return (
    <div>
      <Button variant="outline" icon={ImagePlus} className="w-full" disabled={!!loading} onClick={() => input.current?.click()}>{loading ? `Loading ${Math.min(loading.done + 1, loading.total)} of ${loading.total}` : "Upload photos"}</Button>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden data-testid="book-upload" onChange={async (e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; const added = await addFiles(f); if (added.length === 1) onPick(added[0]); }} />
      {photos.length === 0 ? (
        <p className="mt-3 text-[0.95rem] text-bark">
          Prints you make in the studio appear here too. No photo handy?{" "}
          <button type="button" className="underline underline-offset-4" onClick={async () => onPick(await addSample("window"))}>Use a sample</button>
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-1">{photos.map((p) => <Item key={p.id} photo={p} onPick={onPick} />)}</div>
      )}
    </div>
  );
}
