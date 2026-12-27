"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { BookOpen, Download, FileText, Share } from "lucide-react";
import { PAPER, type Album, type PaperSize } from "@/lib/scrapbook/types";
import { exportFlipbook, exportPdf, padToFour, PDF_KINDS, softPages, type PdfKind } from "@/lib/book/export";
import { canShare, fileSlug, formatBytes, saveBlob, shareBlob } from "@/lib/export";
import { goToPage, patchAlbum } from "@/lib/store/scrapbook";
import { errorText, toast } from "@/lib/store/feedback";
import { usePhotos } from "@/lib/store/photos";
import { Button } from "@/components/ui/Button";
import { Group, Segmented } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";
import { emptyIn } from "@/components/scrapbook/actions";
import { findPhoto } from "@/components/scrapbook/usePhotoFinder";

const useKind = create<{ kind: PdfKind }>(() => ({ kind: "shop" }));
const list = (n: number[]) => (n.length === 1 ? `page ${n[0]}` : `pages ${n.slice(0, -1).join(", ")} and ${n.at(-1)}`);

interface Result { blob: Blob; name: string }

export function BookDownload({ album, onPreview }: { album: Album; onPreview: () => void }) {
  const { kind } = useKind();
  usePhotos((s) => s.photos);
  const [busy, setBusy] = useState<{ what: "pdf" | "html"; done: number; total: number } | null>(null);
  const [results, setResults] = useState<{ pdf?: Result; html?: Result }>({});
  const stop = useRef<AbortController | null>(null);
  useEffect(() => { setResults({}); }, [album]);
  useEffect(() => { setResults((r) => ({ html: r.html })); }, [kind]);
  useEffect(() => () => stop.current?.abort(), []);

  const pages = album.pages.length;
  const empties = album.pages.flatMap((d, i) => (emptyIn(d).length ? [i + 1] : []));
  const holes = album.pages.reduce((n, d) => n + emptyIn(d).length, 0);
  const soft = kind === "screen" ? [] : softPages(album, findPhoto);
  const sheets = padToFour(album.pages).length / 4;
  const extra = sheets * 4 - pages;
  const slug = fileSlug(album.title) || "little-moments-book";
  const [w, h] = PAPER[album.paper].mm;

  const make = async (what: "pdf" | "html") => {
    const ctl = (stop.current = new AbortController());
    setBusy({ what, done: 0, total: pages });
    try {
      const progress = { signal: ctl.signal, onPage: (done: number, total: number) => setBusy({ what, done, total }) };
      const blob = what === "pdf" ? await exportPdf(album, findPhoto, kind, progress) : await exportFlipbook(album, findPhoto, progress);
      if (ctl.signal.aborted) return;
      const name = what === "pdf" ? `${slug}${kind === "shop" ? "-print" : kind === "booklet" ? "-booklet" : ""}.pdf` : `${slug}.html`;
      saveBlob(blob, name);
      setResults((r) => ({ ...r, [what]: { blob, name } }));
      toast(what === "pdf" ? "PDF downloaded" : "Flip book downloaded");
    } catch (e) {
      if (!ctl.signal.aborted) toast(errorText(e), "error");
    } finally {
      setBusy(null);
    }
  };
  const label = (what: "pdf" | "html", idle: string) => (busy?.what === what ? (busy.done < busy.total ? `Page ${busy.done + 1} of ${busy.total}` : "Putting it together") : idle);
  const cancel = busy && <Button variant="quiet" className="mt-1 w-full" onClick={() => { stop.current?.abort(); toast("Download cancelled"); }}>Cancel</Button>;
  const file = (r?: Result) => r && (
    <div className="mt-3 rounded-lg bg-paper px-3.5 py-3">
      <p className="truncate font-semibold">{r.name}</p>
      <p className="text-[0.95rem] text-bark">{formatBytes(r.blob.size)}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button small variant="outline" icon={Download} onClick={() => saveBlob(r.blob, r.name)}>Save again</Button>
        {canShare(r.blob, r.name) && <Button small variant="outline" icon={Share} onClick={() => shareBlob(r.blob, r.name).catch((e) => toast(errorText(e), "error"))}>Share</Button>}
      </div>
    </div>
  );

  return (
    <>
      {holes > 0 && (
        <div className="mb-2 rounded-md bg-butter/60 px-3.5 py-2.5 text-[0.95rem]">
          {holes === 1 ? "1 empty frame" : `${holes} empty frames`} on {list(empties)}. They will be left out of the downloads.{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => goToPage(empties[0] - 1)}>Go to page {empties[0]}</button>
        </div>
      )}
      <Group title="PDF for printing">
        <Segmented<PaperSize> label="Page size" value={album.paper} onChange={(paper) => patchAlbum({ paper })} options={(Object.keys(PAPER) as PaperSize[]).map((id) => ({ value: id, name: `${PAPER[id].name}, ${PAPER[id].note}`, label: <span className="py-1 leading-tight">{PAPER[id].name}<span className="block text-[0.875rem] font-normal text-bark">{PAPER[id].note}</span></span> }))} />
        <div role="radiogroup" aria-label="Kind of PDF" className="mt-3 grid gap-1">
          {PDF_KINDS.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={o.id === kind} onClick={() => useKind.setState({ kind: o.id })} className={cx("flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors", o.id === kind ? "bg-sand" : "hover:bg-sand/50")}>
              <span className={cx("mt-1 size-4 shrink-0 rounded-full border-bark", o.id === kind ? "border-[5px]" : "border-[1.5px]")} aria-hidden />
              <span className="leading-snug"><span className="font-semibold">{o.name}</span><span className="block text-[0.95rem] text-bark">{o.note}</span></span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[0.95rem] text-bark">
          {kind === "booklet"
            ? `Uses ${sheets} ${sheets === 1 ? "sheet" : "sheets"} of ${album.paper === "a5" ? "A4" : "A3"} paper. Print on both sides, flipping on the short edge, then stack, fold and staple the middle.${album.paper === "a4" ? " Choose A5 if your printer only takes A4." : ""}`
            : kind === "shop"
              ? `Ask for ${w} × ${h} mm, full colour, trimmed, stapled in the middle.`
              : `Opens as facing pages in most PDF readers.`}
          {kind !== "screen" && extra > 0 && ` Stapled books need pages in fours, so ${extra === 1 ? "1 blank page" : `${extra} blank pages`} ${kind === "booklet" ? "will be added before the back cover" : "should be added, or ask the shop"}.`}
        </p>
        {soft.length > 0 && <p className="mt-2 text-[0.95rem] text-brick">Photos on {list(soft)} may print slightly soft. Use a larger original, a smaller frame, or A5.</p>}
        <Button icon={FileText} className="mt-4 w-full" disabled={!!busy} onClick={() => make("pdf")}>{label("pdf", "Download PDF")}</Button>
        {busy?.what === "pdf" && cancel}
        {file(results.pdf)}
      </Group>
      <Group title="Flip book you can send">
        <p className="-mt-2 mb-3 text-[0.95rem] text-bark">A hardcover book in one HTML file. The cover opens, the pages bend as you turn them, and it works offline.</p>
        <Button variant="outline" icon={BookOpen} className="mb-2 w-full" onClick={onPreview} disabled={!!busy}>Try it here first</Button>
        <Button icon={Download} className="w-full" disabled={!!busy} onClick={() => make("html")}>{label("html", "Download flip book")}</Button>
        {busy?.what === "html" && cancel}
        {file(results.html)}
        <p className="mt-3 text-[0.95rem] text-bark">On WhatsApp, send it as a document, not a photo. On Android, open it with Chrome. On an iPhone, tap it and swipe. If the pages only slide past, <Link href="/read" className="underline underline-offset-4">open the file here</Link>.</p>
      </Group>
    </>
  );
}
