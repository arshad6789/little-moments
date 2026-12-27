"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Album } from "@/lib/scrapbook/types";
import { renderPages } from "@/lib/book/export";
import { errorText } from "@/lib/store/feedback";
import { findPhoto } from "@/components/scrapbook/usePhotoFinder";
import { IconButton } from "@/components/ui/Button";
import { FlipBook } from "./FlipBook";

/** The finished book, full screen, with pages that turn. */
export function FlipPreview({ album, onClose }: { album: Album; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [done, setDone] = useState(0);
  const [pages, setPages] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    const stop = new AbortController();
    let urls: string[] = [];
    renderPages(album.pages, findPhoto, { scale: 0.85, jpeg: 0.86, quality: "preview", signal: stop.signal, onPage: setDone }).then(
      (images) => { if (!stop.signal.aborted) setPages((urls = images.map((i) => URL.createObjectURL(i.blob)))); },
      (e) => { if (!stop.signal.aborted) setError(errorText(e)); },
    );
    return () => { stop.abort(); urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [album]);
  return (
    <dialog ref={dialog} aria-label={`Preview of ${album.title}`} data-no-keys onCancel={(e) => { e.preventDefault(); onClose(); }} className="linen m-0 h-dvh max-h-none w-screen max-w-none p-0 text-ink">
      {pages ? <FlipBook pages={pages} title={album.title} className="absolute inset-0" /> : (
        <div className="grid h-full place-items-center p-6 text-center">
          {error ? <p role="alert">{error}</p> : (
            <div role="status">
              <p className="font-display text-3xl">Binding your book</p>
              <p className="mt-1 text-bark">Page {Math.min(done + 1, album.pages.length)} of {album.pages.length}</p>
              <div className="mx-auto mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-leaf/70"><div className="h-full bg-ink transition-[width]" style={{ width: `${(done / album.pages.length) * 100}%` }} /></div>
            </div>
          )}
        </div>
      )}
      <div className="absolute right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,env(safe-area-inset-top))] rounded-lg bg-leaf/85"><IconButton label="Close preview" icon={X} tipSide="left" onClick={onClose} /></div>
    </dialog>
  );
}
