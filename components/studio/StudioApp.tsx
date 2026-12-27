"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Download, Frame, Image as ImageIcon, PenLine, RectangleVertical, RefreshCw, RotateCcw, SlidersHorizontal, SquareSplitHorizontal, Trash2, X, type LucideIcon } from "lucide-react";
import type { FormatId, PresetId } from "@/lib/types";
import { PRESETS } from "@/lib/film/presets";
import { FORMATS } from "@/lib/print/formats";
import { defaultSettings } from "@/lib/print/defaults";
import { ACCEPT, addFiles, clearPhotos, hydratePhotos, removePhoto, replacePhoto, setActive, usePhotos } from "@/lib/store/photos";
import { allPages, hydrateBook } from "@/lib/store/scrapbook";
import { isSlot } from "@/lib/scrapbook/types";
import { askConfirm, toast } from "@/lib/store/feedback";
import { Button, IconButton } from "@/components/ui/Button";
import { cx } from "@/lib/utils";
import { PrintStage } from "./PrintStage";
import { PhotoStrip } from "./PhotoStrip";
import { UploadZone } from "./UploadZone";
import { edit, useActivePhoto, useStudioUi, type StudioTab } from "./useStudio";
import { FormatPanel } from "./panels/FormatPanel";
import { FilmPanel } from "./panels/FilmPanel";
import { AdjustPanel } from "./panels/AdjustPanel";
import { FramePanel } from "./panels/FramePanel";
import { CaptionPanel } from "./panels/CaptionPanel";
import { DownloadPanel } from "./panels/DownloadPanel";

/** In working order: every setting first, download at the end. */
const TABS: { id: StudioTab; name: string; icon: LucideIcon }[] = [
  { id: "format", name: "Format", icon: RectangleVertical },
  { id: "film", name: "Film", icon: ImageIcon },
  { id: "adjust", name: "Adjust", icon: SlidersHorizontal },
  { id: "frame", name: "Frame", icon: Frame },
  { id: "caption", name: "Caption", icon: PenLine },
  { id: "download", name: "Download", icon: Download },
];
const PANELS = { format: FormatPanel, film: FilmPanel, adjust: AdjustPanel, frame: FramePanel, caption: CaptionPanel, download: DownloadPanel };

export function StudioApp() {
  const ready = usePhotos((s) => s.ready);
  const count = usePhotos((s) => s.photos.length);
  const photo = useActivePhoto();
  const { tab, compare } = useStudioUi();
  const [over, setOver] = useState(false);
  const replaceInput = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    hydratePhotos();
    hydrateBook();
    const q = new URLSearchParams(location.search);
    const preset = PRESETS.find((p) => p.id === q.get("film"))?.id as PresetId | undefined;
    const format = FORMATS.find((f) => f.id === q.get("format"))?.id as FormatId | undefined;
    if (preset || format) usePhotos.setState({ startWith: { preset, format } });
  }, []);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("photo");
    if (ready && id && usePhotos.getState().photos.some((p) => p.id === id)) setActive(id);
  }, [ready]);
  useEffect(() => { panel.current?.scrollTo(0, 0); }, [tab]);

  const go = (t: StudioTab) => useStudioUi.setState({ tab: t });
  const usedInBook = (ids: string[]) => allPages().some((d) => d.els.some((e) => isSlot(e) && e.photoId && ids.includes(e.photoId)));

  const reset = async () => {
    if (!photo) return;
    if (await askConfirm({ title: "Reset this photo?", body: "Film, sliders, frame, caption and position go back to how they started. The photo itself stays.", action: "Reset photo" })) {
      edit((s) => ({ ...defaultSettings(s.format) }));
      toast("Photo reset");
    }
  };
  const remove = async () => {
    if (!photo) return;
    const extra = usedInBook([photo.id]) ? " Its place in your scrapbook or book will become an empty frame." : "";
    if (await askConfirm({ title: "Remove this photo?", body: `Its edits go with it.${extra} Your original file isn't touched.`, action: "Remove photo", danger: true })) removePhoto(photo.id);
  };
  const clear = async () => {
    const extra = usedInBook(usePhotos.getState().photos.map((p) => p.id)) ? " Photos in your scrapbook and book will become empty frames." : "";
    if (await askConfirm({ title: `Clear ${count === 1 ? "this photo" : `all ${count} photos`}?`, body: `Every edit in the studio will be lost.${extra} Your original files aren't touched.`, action: "Clear studio", danger: true })) {
      clearPhotos();
      toast("Studio cleared");
    }
  };

  const Panel = PANELS[tab];
  const i = TABS.findIndex((t) => t.id === tab);
  return (
    <main
      id="main"
      className="flex h-[calc(100dvh-3.5rem-1px)] min-h-[30rem] flex-col lg:flex-row"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); addFiles([...e.dataTransfer.files]); }}
    >
      {count > 0 && <PhotoStrip />}
      <section aria-label="Preview" className="linen relative flex min-h-0 min-w-0 grow flex-col">
        {photo ? (
          <>
            <h1 className="sr-only">Photo studio</h1>
            <div className="z-10 flex shrink-0 justify-between p-1.5 pb-0 lg:absolute lg:inset-x-0 lg:top-0 lg:p-3">
              <div className="flex rounded-lg bg-leaf/75">
                <IconButton label={compare ? "Hide before and after" : "Before and after"} icon={SquareSplitHorizontal} pressed={compare} onClick={() => useStudioUi.setState({ compare: !compare })} className="[&[data-tip]::after]:left-0 [&[data-tip]::after]:translate-x-0" />
                <IconButton label="Reset this photo" icon={RotateCcw} onClick={reset} />
              </div>
              <div className="flex rounded-lg bg-leaf/75">
                <IconButton label="Replace photo" icon={RefreshCw} onClick={() => replaceInput.current?.click()} />
                <IconButton label="Remove photo" icon={X} tipSide="right" onClick={remove} />
                <IconButton label="Clear studio" icon={Trash2} tipSide="right" onClick={clear} />
              </div>
              <input ref={replaceInput} type="file" accept={ACCEPT} hidden data-testid="replace" onChange={(e) => { const f = e.target.files?.[0]; if (f) replacePhoto(photo.id, f); e.target.value = ""; }} />
            </div>
            <div className="flex min-h-0 grow p-1.5 lg:p-8">
              <PrintStage photo={photo} compare={compare} />
            </div>
            {compare && <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[0.95rem] text-ink"><span className="rounded bg-leaf/80 px-2 py-0.5">Original on the left, film on the right</span></p>}
          </>
        ) : ready ? <UploadZone /> : <p role="status" className="m-auto text-bark">Opening your studio</p>}
        {over && <div className="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-xl border-2 border-dashed border-ink bg-leaf/85 font-display text-3xl">Drop to add photos</div>}
      </section>

      {photo && (
        <aside aria-label="Settings" className="flex h-[43dvh] shrink-0 flex-col bg-leaf shadow-[0_-4px_18px_-8px_rgb(62_42_24/0.35)] lg:h-auto lg:w-[24.5rem]">
          <div role="tablist" aria-label="Editing steps" className="grid shrink-0 grid-cols-6 border-b border-sand px-1">
            {TABS.map((t, n) => (
              <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={t.id === tab} aria-controls="studio-panel" tabIndex={t.id === tab ? 0 : -1} onClick={() => go(t.id)}
                onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; const next = d && TABS[n + d]; if (next) { go(next.id); document.getElementById(`tab-${next.id}`)?.focus(); } }}
                className={cx("flex min-h-15 flex-col items-center justify-center gap-1 border-b-2 text-[0.8125rem] leading-none", t.id === tab ? "border-ink font-semibold" : "border-transparent text-bark hover:text-ink")}>
                <t.icon size={19} strokeWidth={1.7} aria-hidden />
                {t.name}
              </button>
            ))}
          </div>
          <div ref={panel} id="studio-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={-1} className="thin-scroll min-h-0 grow overflow-y-auto overscroll-contain px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <Panel photo={photo} />
            <div className="flex gap-2 py-4">
              {i > 0 && <Button variant="quiet" icon={ChevronLeft} onClick={() => go(TABS[i - 1].id)}>{TABS[i - 1].name}</Button>}
              {i < TABS.length - 1 && <Button variant={i === TABS.length - 2 ? "primary" : "outline"} className="grow" onClick={() => go(TABS[i + 1].id)}>{i === TABS.length - 2 ? "Done, go to download" : `Next: ${TABS[i + 1].name.toLowerCase()}`}</Button>}
            </div>
          </div>
        </aside>
      )}
    </main>
  );
}
