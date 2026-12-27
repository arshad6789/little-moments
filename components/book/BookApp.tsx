"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { BookOpen, ChevronLeft, ChevronRight, Download, Flower2, Images, LayoutTemplate, Maximize2, Minimize2, Redo2, StickyNote, Type, Undo2, type LucideIcon } from "lucide-react";
import { albumFromStarter, STARTERS } from "@/lib/book/starters";
import { addFiles, hydratePhotos, usePhotos } from "@/lib/store/photos";
import { goToPage, hydrateBook, openWorkspace, redo, select, setAlbum, undo, useBook } from "@/lib/store/scrapbook";
import { PhotosPanel } from "@/components/editor/PhotosPanel";
import { TextPanel } from "@/components/editor/TextPanel";
import { useEditorKeys } from "@/components/editor/useEditorKeys";
import { placePhoto } from "@/components/scrapbook/actions";
import { Inspector } from "@/components/scrapbook/Inspector";
import { PaperPicker } from "@/components/scrapbook/PagePanel";
import { PageStage } from "@/components/scrapbook/PageStage";
import { StickerPanel } from "@/components/scrapbook/StickerPanel";
import { IconButton } from "@/components/ui/Button";
import { cx } from "@/lib/utils";
import { BookDownload } from "./BookDownload";
import { BookStart } from "./BookStart";
import { FlipPreview } from "./FlipPreview";
import { PagesPanel, usePagesUi } from "./PagesPanel";
import { PageStrip } from "./PageStrip";

type Tab = "pages" | "photos" | "stickers" | "text" | "paper" | "download";
const useTab = create<{ tab: Tab }>(() => ({ tab: "photos" }));
/** Everything you set comes first; download is the last step. */
const TABS: { id: Tab; name: string; icon: LucideIcon }[] = [
  { id: "pages", name: "Pages", icon: LayoutTemplate },
  { id: "photos", name: "Photos", icon: Images },
  { id: "stickers", name: "Stickers", icon: Flower2 },
  { id: "text", name: "Text", icon: Type },
  { id: "paper", name: "Paper", icon: StickyNote },
  { id: "download", name: "Download", icon: Download },
];

export function BookApp() {
  const { ready: loaded, workspace, album, page, doc, selected, past, future } = useBook();
  const ready = loaded && workspace === "book";
  const photosReady = usePhotos((s) => s.ready);
  const { tab } = useTab();
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState(false);
  /** On a phone, folds the tools away to give the page more room. */
  const [wide, setWide] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { hydratePhotos(); hydrateBook(); }, []);
  useEffect(() => { if (loaded) openWorkspace("book"); }, [loaded]);
  useEffect(() => {
    if (!ready) return;
    const s = STARTERS.find((x) => x.id === new URLSearchParams(location.search).get("start"));
    if (!s) return;
    window.history.replaceState(null, "", "/book");
    if (!useBook.getState().album) setAlbum(albumFromStarter(s));
  }, [ready]);
  useEditorKeys(useCallback((by: -1 | 1) => goToPage(useBook.getState().page + by), []));
  useEffect(() => { panel.current?.scrollTo(0, 0); if (selected) setWide(false); }, [tab, selected]);

  if (!ready || !photosReady) return <main id="main" className="linen grid h-[calc(100dvh-3.5rem-1px)] place-items-center"><p role="status" className="text-bark">Opening your book</p></main>;
  if (!album || !doc) return <BookStart />;

  const el = doc.els.find((e) => e.id === selected);
  const show = (t: Tab) => { select(null); setWide(false); useTab.setState({ tab: t }); };
  return (
    <main id="main" className="flex h-[calc(100dvh-3.5rem-1px)] min-h-[30rem] flex-col lg:flex-row"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={async (e) => { e.preventDefault(); setOver(false); for (const p of await addFiles([...e.dataTransfer.files])) placePhoto(p, undefined, "picture"); }}>
      <section aria-label="Page" className="linen relative flex min-h-0 min-w-0 grow flex-col">
        <h1 className="sr-only">Book editor</h1>
        <div className="z-10 flex shrink-0 items-center justify-between gap-1 p-1.5 lg:p-3">
          <div className="flex rounded-lg bg-leaf/75">
            <IconButton label="Undo" icon={Undo2} disabled={!past.length} onClick={undo} />
            <IconButton label="Redo" icon={Redo2} disabled={!future.length} onClick={redo} />
          </div>
          <div className="flex items-center rounded-lg bg-leaf/75">
            <IconButton label="Previous page" icon={ChevronLeft} disabled={page === 0} onClick={() => goToPage(page - 1)} />
            <span role="status" className="min-w-14 text-center tabular-nums">{page + 1} of {album.pages.length}</span>
            <IconButton label="Next page" icon={ChevronRight} disabled={page === album.pages.length - 1} onClick={() => goToPage(page + 1)} />
          </div>
          <div className="flex rounded-lg bg-leaf/75">
            <IconButton label={wide ? "Show the tools" : "Bigger page"} icon={wide ? Minimize2 : Maximize2} className="lg:hidden" onClick={() => { select(null); setWide(!wide); }} />
            <IconButton label="Preview the book" icon={BookOpen} tipSide="right" onClick={() => setPreview(true)} />
          </div>
        </div>
        <div className="flex min-h-0 grow px-4 pb-3 lg:px-10 lg:pb-6"><PageStage doc={doc} /></div>
        <PageStrip onAdd={() => { usePagesUi.setState({ mode: "add" }); show("pages"); }} />
        {over && <div className="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-xl border-2 border-dashed border-ink bg-leaf/85 font-display text-3xl">Drop to add photos</div>}
      </section>

      <aside aria-label="Tools" className={cx("flex shrink-0 flex-col bg-leaf shadow-[0_-4px_18px_-8px_rgb(62_42_24/0.35)] lg:h-auto lg:w-[24.5rem]", !wide && "h-[40dvh]")}>
        <div role="tablist" aria-label="Book tools" className="grid shrink-0 grid-cols-6 border-b border-sand px-1">
          {TABS.map((t, n) => {
            const on = !el && t.id === tab;
            return (
              <button key={t.id} id={`book-${t.id}`} type="button" role="tab" aria-selected={on} aria-controls="book-panel" tabIndex={t.id === tab ? 0 : -1} onClick={() => show(t.id)}
                onKeyDown={(e) => { const next = TABS[n + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0)]; if (next && next !== t) { show(next.id); document.getElementById(`book-${next.id}`)?.focus(); } }}
                className={cx("flex min-h-15 flex-col items-center justify-center gap-1 border-b-2 text-[0.8125rem] leading-none", on ? "border-ink font-semibold" : "border-transparent text-bark hover:text-ink")}>
                <t.icon size={19} strokeWidth={1.7} aria-hidden />{t.name}
              </button>
            );
          })}
        </div>
        <div ref={panel} id="book-panel" role="tabpanel" tabIndex={-1} aria-label={el ? "Selected item" : TABS.find((t) => t.id === tab)!.name} className={cx("thin-scroll min-h-0 grow overflow-y-auto overscroll-contain px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4", wide && "hidden lg:block")}>
          {el ? <Inspector key={el.id} el={el} index={doc.els.indexOf(el)} count={doc.els.length} />
            : tab === "pages" ? <PagesPanel />
            : tab === "photos" ? <PhotosPanel />
            : tab === "stickers" ? <StickerPanel />
            : tab === "text" ? <TextPanel />
            : tab === "paper" ? <PaperPicker doc={doc} bold />
            : <BookDownload album={album} onPreview={() => setPreview(true)} />}
        </div>
      </aside>
      {preview && <FlipPreview album={album} onClose={() => setPreview(false)} />}
    </main>
  );
}
