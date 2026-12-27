"use client";
import { useEffect, useId, useRef, useState } from "react";
import { create } from "zustand";
import { Download, FolderDown, Share } from "lucide-react";
import type { Photo } from "@/lib/types";
import { canShare, exportPrint, fileSlug, formatBytes, PRINT_SIZES, safeEdge, saveBlob, shareBlob, zipFiles, type PrintSizeId } from "@/lib/export";
import { formatById, printLayout } from "@/lib/print/formats";
import { SHADOW_PAD } from "@/lib/print/render";
import { usePhotos } from "@/lib/store/photos";
import { errorText, toast } from "@/lib/store/feedback";
import { Button } from "@/components/ui/Button";
import { Group, Toggle } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";

const useOptions = create<{ size: PrintSizeId; shadow: boolean; names: Record<string, string> }>(() => ({ size: "high", shadow: false, names: {} }));

export function DownloadPanel({ photo }: { photo: Photo }) {
  const nameId = useId();
  const { size, shadow, names } = useOptions();
  const photos = usePhotos((s) => s.photos);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string; name: string; width: number; height: number } | null>(null);
  const s = photo.settings;
  const l = printLayout(s.format, s.frame);
  const pad = shadow ? SHADOW_PAD * 2 : 0;
  const px = (edge: number) => { const k = safeEdge(l, edge, shadow) / Math.max(l.w, l.h); return `${Math.round((l.w + pad) * k)} × ${Math.round((l.h + pad) * k)} px`; };
  const fallback = fileSlug(s.caption.text || photo.name) || "little-moment";
  const name = names[photo.id] ?? fallback;
  const edge = PRINT_SIZES.find((x) => x.id === size)!.edge;

  // A finished file no longer matches once anything about the print changes.
  const key = JSON.stringify([photo.id, photo.rev, s, size, shadow]);
  const current = useRef(key);
  current.current = key;
  useEffect(() => { setResult(null); }, [key]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const download = async () => {
    setBusy("Printing at full size");
    try {
      const started = key;
      const r = await exportPrint(photo, edge, shadow);
      const file = `${fileSlug(name) || fallback}.png`;
      saveBlob(r.blob, file);
      if (started === current.current) setResult({ ...r, name: file, url: URL.createObjectURL(r.blob) });
      toast("Print downloaded");
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy("");
  };

  const downloadAll = async () => {
    try {
      const files: { name: string; blob: Blob }[] = [];
      const used = new Set<string>();
      for (const [i, p] of photos.entries()) {
        setBusy(`Printing ${i + 1} of ${photos.length}`);
        const base = fileSlug(names[p.id] ?? (p.settings.caption.text || p.name)) || "little-moment";
        let n = base;
        for (let j = 2; used.has(n); j++) n = `${base}-${j}`;
        used.add(n);
        files.push({ name: `${n}.png`, blob: (await exportPrint(p, edge, shadow)).blob });
      }
      setBusy("Packing the zip");
      saveBlob(await zipFiles(files), "little-moments.zip");
      toast(`${files.length} prints downloaded`);
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy("");
  };

  return (
    <>
      <Group title="Size">
        <div role="radiogroup" aria-label="Size" className="grid gap-1">
          {PRINT_SIZES.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={o.id === size} onClick={() => useOptions.setState({ size: o.id })}
              className={cx("flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors", o.id === size ? "bg-sand" : "hover:bg-sand/50")}>
              <span className={cx("mt-1 size-4 shrink-0 rounded-full border-bark", o.id === size ? "border-[5px]" : "border-[1.5px]")} aria-hidden />
              <span className="grow leading-snug"><span className="font-semibold">{o.name}</span><span className="block text-[0.95rem] text-bark">{o.note}</span></span>
              <span className="whitespace-nowrap text-[0.95rem] tabular-nums text-bark">{px(o.edge)}</span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="File">
        <label htmlFor={nameId} className="mb-1 block">Name</label>
        <div className="relative">
          <input id={nameId} className="field pr-14" value={name} maxLength={48} onChange={(e) => useOptions.setState({ names: { ...names, [photo.id]: e.target.value } })} />
          <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-bark">.png</span>
        </div>
        <div className="mt-3"><Toggle label="Include the shadow" hint="On a transparent background" checked={shadow} onChange={(v) => useOptions.setState({ shadow: v })} /></div>
        <p className="mt-3 text-[0.95rem] text-bark">No watermark. Opens at true {formatById(s.format).name} size in print software.</p>
      </Group>
      <div className="grid gap-2 py-5">
        <Button icon={Download} disabled={!!busy} onClick={download} className="w-full">{busy || "Download print"}</Button>
        {photos.length > 1 && <Button variant="outline" icon={FolderDown} disabled={!!busy} onClick={downloadAll} className="w-full">Download all {photos.length} as a zip</Button>}
        {result && (
          <div className="mt-2 flex items-center gap-4 rounded-lg bg-paper p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.url} alt="The finished print" className="h-24 w-auto max-w-28 object-contain" />
            <div className="min-w-0 grow">
              <p className="truncate font-semibold">{result.name}</p>
              <p className="text-[0.95rem] tabular-nums text-bark">{result.width} × {result.height} px, {formatBytes(result.blob.size)}</p>
              {canShare(result.blob, result.name) && (
                <Button small variant="outline" icon={Share} className="mt-2" onClick={() => shareBlob(result.blob, result.name).catch((e) => toast(errorText(e), "error"))}>Share or save to Photos</Button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
