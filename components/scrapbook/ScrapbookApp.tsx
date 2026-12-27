"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { Download, Flower2, Images, Redo2, StickyNote, Trash2, Type, Undo2, type LucideIcon } from "lucide-react";
import { docFromTemplate, templateById } from "@/lib/scrapbook/templates";
import { addFiles, hydratePhotos, usePhotos } from "@/lib/store/photos";
import { blankDoc, hydrateBook, openWorkspace, redo, select, setDoc, undo, useBook } from "@/lib/store/scrapbook";
import { askConfirm, toast } from "@/lib/store/feedback";
import { Button, buttonClass, IconButton } from "@/components/ui/Button";
import { PhotosPanel } from "@/components/editor/PhotosPanel";
import { TextPanel } from "@/components/editor/TextPanel";
import { useEditorKeys } from "@/components/editor/useEditorKeys";
import { cx } from "@/lib/utils";
import { placePhoto } from "./actions";
import { DownloadPanel } from "./DownloadPanel";
import { Inspector } from "./Inspector";
import { PagePanel, SizePicker } from "./PagePanel";
import { PageStage } from "./PageStage";
import { StickerPanel } from "./StickerPanel";

type Tab = "page" | "photos" | "stickers" | "text" | "download";
const useTab = create<{ tab: Tab }>(() => ({ tab: "photos" }));
const TABS: { id: Tab; name: string; icon: LucideIcon }[] = [
  { id: "page", name: "Paper", icon: StickyNote },
  { id: "photos", name: "Photos", icon: Images },
  { id: "stickers", name: "Stickers", icon: Flower2 },
  { id: "text", name: "Text", icon: Type },
  { id: "download", name: "Download", icon: Download },
];

export function ScrapbookApp() {
  const { ready: loaded, workspace, doc, selected, past, future } = useBook();
  const ready = loaded && workspace === "page";
  const photosReady = usePhotos((s) => s.ready);
  const { tab } = useTab();
  const [over, setOver] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { hydratePhotos(); hydrateBook(); }, []);

  useEffect(() => { if (loaded) openWorkspace("page"); }, [loaded]);

  // Arriving from the templates page
  useEffect(() => {
    if (!ready) return;
    const t = templateById(new URLSearchParams(location.search).get("template"));
    if (!t) return;
    window.history.replaceState(null, "", "/scrapbook");
    const start = () => { setDoc(docFromTemplate(t)); useTab.setState({ tab: "photos" }); };
    const now = useBook.getState().doc;
    if (!now?.els.length) start();
    else askConfirm({ title: `Start ${t.name}?`, body: "It replaces the page you have open. You can undo this until you close the tab.", action: "Use template" }).then((y) => y && start());
  }, [ready]);

  useEditorKeys();
  useEffect(() => { panel.current?.scrollTo(0, 0); }, [tab, selected]);

  if (!ready || !photosReady) return <main id="main" className="linen grid h-[calc(100dvh-3.5rem-1px)] place-items-center"><p role="status" className="text-bark">Opening your scrapbook</p></main>;

  if (!doc)
    return (
      <main id="main" className="linen grid min-h-[calc(100dvh-3.5rem-1px)] place-items-center p-5">
        <div className="w-full max-w-md rounded-[4px] bg-[#fbfaf6] p-6 shadow-card">
          <h1 className="font-display text-3xl">Start a scrapbook page</h1>
          <p className="mt-1 text-bark">Pick a blank page, or begin with a template and drop your photos in.</p>
          <div className="mt-5"><SizePicker onChange={(s) => setDoc(blankDoc(s))} /></div>
          <Link href="/templates" className={cx(buttonClass(), "mt-5 w-full")}>Browse templates</Link>
          {past.length > 0 && <Button variant="quiet" icon={Undo2} className="mt-2 w-full" onClick={undo}>Bring back the last page</Button>}
        </div>
      </main>
    );

  const el = doc.els.find((e) => e.id === selected);
  const clear = async () => {
    if (await askConfirm({ title: "Clear this page?", body: "Everything on it goes. Your photos stay in the studio, and you can undo until you close the tab.", action: "Clear page", danger: true })) {
      setDoc(null);
      toast("Page cleared");
    }
  };
  return (
    <main id="main" className="flex h-[calc(100dvh-3.5rem-1px)] min-h-[30rem] flex-col lg:flex-row"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={async (e) => { e.preventDefault(); setOver(false); for (const p of await addFiles([...e.dataTransfer.files])) placePhoto(p); }}>
      <section aria-label="Page" className="linen relative flex min-h-0 min-w-0 grow flex-col">
        <h1 className="sr-only">Scrapbook editor</h1>
        <div className="z-10 flex shrink-0 justify-between p-1.5 lg:p-3">
          <div className="flex rounded-lg bg-leaf/75">
            <IconButton label="Undo" icon={Undo2} disabled={!past.length} onClick={undo} />
            <IconButton label="Redo" icon={Redo2} disabled={!future.length} onClick={redo} />
          </div>
          <div className="flex rounded-lg bg-leaf/75"><IconButton label="Clear page" icon={Trash2} tipSide="right" onClick={clear} /></div>
        </div>
        <div className="flex min-h-0 grow px-4 pb-4 lg:px-10 lg:pb-10"><PageStage doc={doc} /></div>
        {over && <div className="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-xl border-2 border-dashed border-ink bg-leaf/85 font-display text-3xl">Drop to add photos</div>}
      </section>

      <aside aria-label="Tools" className="flex h-[42dvh] shrink-0 flex-col bg-leaf shadow-[0_-4px_18px_-8px_rgb(62_42_24/0.35)] lg:h-auto lg:w-[24.5rem]">
        <div role="tablist" aria-label="Scrapbook tools" className="grid shrink-0 grid-cols-5 border-b border-sand px-1">
          {TABS.map((t, n) => {
            const on = !el && t.id === tab;
            return (
              <button key={t.id} id={`tool-${t.id}`} type="button" role="tab" aria-selected={on} aria-controls="tool-panel" tabIndex={t.id === tab ? 0 : -1}
                onClick={() => { select(null); useTab.setState({ tab: t.id }); }}
                onKeyDown={(e) => { const next = TABS[n + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0)]; if (next && next !== t) { useTab.setState({ tab: next.id }); document.getElementById(`tool-${next.id}`)?.focus(); } }}
                className={cx("flex min-h-15 flex-col items-center justify-center gap-1 border-b-2 text-[0.8125rem] leading-none", on ? "border-ink font-semibold" : "border-transparent text-bark hover:text-ink")}>
                <t.icon size={19} strokeWidth={1.7} aria-hidden />{t.name}
              </button>
            );
          })}
        </div>
        <div ref={panel} id="tool-panel" role="tabpanel" tabIndex={-1} aria-label={el ? "Selected item" : TABS.find((t) => t.id === tab)!.name} className="thin-scroll min-h-0 grow overflow-y-auto overscroll-contain px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
          {el ? <Inspector key={el.id} el={el} index={doc.els.indexOf(el)} count={doc.els.length} /> : tab === "page" ? <PagePanel doc={doc} /> : tab === "photos" ? <PhotosPanel /> : tab === "stickers" ? <StickerPanel /> : tab === "text" ? <TextPanel /> : <DownloadPanel key={doc.name} doc={doc} />}
        </div>
      </aside>
    </main>
  );
}
