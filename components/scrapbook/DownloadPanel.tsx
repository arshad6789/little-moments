"use client";
import { useEffect, useId, useState } from "react";
import { Download, Share } from "lucide-react";
import type { Doc } from "@/lib/scrapbook/types";
import { EXPORT_SCALE, PAGE_SIZES } from "@/lib/scrapbook/types";
import { canShare, canvasToPng, fileSlug, formatBytes, saveBlob, shareBlob, withPhysicalSize } from "@/lib/export";
import { renderPage } from "@/lib/scrapbook/render";
import { errorText, toast } from "@/lib/store/feedback";
import { usePhotos } from "@/lib/store/photos";
import { freeCanvas } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Group } from "@/components/ui/Controls";
import { emptySlots } from "./actions";
import { findPhoto } from "./usePhotoFinder";

export function DownloadPanel({ doc }: { doc: Doc }) {
  const id = useId();
  const [name, setName] = useState(() => fileSlug(doc.name) || "scrapbook");
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string; name: string } | null>(null);
  usePhotos((s) => s.photos);
  const empty = emptySlots().length;
  const p = PAGE_SIZES[doc.size];
  const w = p.w * EXPORT_SCALE, h = p.h * EXPORT_SCALE;

  useEffect(() => { setResult(null); }, [doc]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const download = async () => {
    setBusy("Laying out the page");
    try {
      const c = await renderPage(doc, findPhoto, { onProgress: (d, t) => setBusy(`Placing ${d} of ${t}`) });
      setBusy("Saving the file");
      const blob = await withPhysicalSize(await canvasToPng(c), 300 / 25.4);
      freeCanvas(c);
      const file = `${fileSlug(name) || "scrapbook"}.png`;
      saveBlob(blob, file);
      setResult({ blob, name: file, url: URL.createObjectURL(blob) });
      toast("Page downloaded");
    } catch (e) {
      toast(errorText(e), "error");
    }
    setBusy("");
  };

  return (
    <Group title="Download page">
      <p className="-mt-2 mb-4 text-[0.95rem] text-bark">PNG, {w} × {h} px. Prints at {(w / 300).toFixed(1)} × {(h / 300).toFixed(1)} inches at 300 dpi. No watermark.</p>
      <label htmlFor={id} className="mb-1 block">Name</label>
      <div className="relative">
        <input id={id} className="field pr-14" value={name} maxLength={48} onChange={(e) => setName(e.target.value)} />
        <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-bark">.png</span>
      </div>
      {empty > 0 && <p className="mt-3 rounded-md bg-butter/60 px-3 py-2 text-[0.95rem]">{empty === 1 ? "1 empty frame will be left out." : `${empty} empty frames will be left out.`} Tap one on the page to add a photo.</p>}
      <Button icon={Download} disabled={!!busy || !doc.els.length} onClick={download} className="mt-4 w-full">{busy || "Download page"}</Button>
      {!doc.els.length && <p className="mt-2 text-[0.95rem] text-bark">Add something to the page first.</p>}
      {result && (
        <div className="mt-4 flex items-center gap-4 rounded-lg bg-paper p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result.url} alt="The finished page" className="h-28 w-auto max-w-32 object-contain shadow-card" />
          <div className="min-w-0 grow">
            <p className="truncate font-semibold">{result.name}</p>
            <p className="text-[0.95rem] text-bark">{formatBytes(result.blob.size)}</p>
            {canShare(result.blob, result.name) && <Button small variant="outline" icon={Share} className="mt-2" onClick={() => shareBlob(result.blob, result.name).catch((e) => toast(errorText(e), "error"))}>Share or save to Photos</Button>}
          </div>
        </div>
      )}
    </Group>
  );
}
