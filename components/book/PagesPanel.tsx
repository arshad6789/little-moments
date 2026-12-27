"use client";
import { create } from "zustand";
import { ArrowLeft, ArrowRight, Copy, Trash2 } from "lucide-react";
import { isSlot, MAX_PAGES, type Doc } from "@/lib/scrapbook/types";
import { blankPage, PAGE_STYLES, pageFromStyle, STYLE_GROUPS, type PageStyle, type StyleGroup } from "@/lib/book/styles";
import { duplicatePage, insertPage, movePage, patchAlbum, removePage, setAlbum, setDoc, useBook } from "@/lib/store/scrapbook";
import { askConfirm, toast } from "@/lib/store/feedback";
import { Button, IconButton } from "@/components/ui/Button";
import { Group, Segmented } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";
import { StylePreview } from "./StylePreview";

type Mode = "add" | "change";
export const usePagesUi = create<{ mode: Mode; group: StyleGroup | "All" }>(() => ({ mode: "add", group: "All" }));

/** Photos already on the page move into the new layout, in order. */
function restyle(doc: Doc, s: PageStyle): Doc {
  const kept = doc.els.filter(isSlot).filter((e) => e.photoId);
  const next = pageFromStyle(s);
  let i = 0;
  return { ...next, els: next.els.map((e) => (isSlot(e) && i < kept.length ? { ...e, photoId: kept[i++].photoId } : e)) as Doc["els"] };
}

/** New pages follow the open one, but never push the back cover off the end. */
export function addPage(doc: Doc) {
  const { album, page } = useBook.getState();
  if (!album) return;
  const at = page === album.pages.length - 1 && album.pages.length > 1 ? page : page + 1;
  if (insertPage(doc, at)) toast(`Added as page ${at + 1}`);
  else toast(`A book holds ${MAX_PAGES} pages. Remove one to add another.`, "error");
}

export function PagesPanel() {
  const album = useBook((s) => s.album)!;
  const page = useBook((s) => s.page);
  const { mode, group } = usePagesUi();
  const total = album.pages.length;
  const pick = (s: PageStyle) => {
    if (mode === "add") return addPage(pageFromStyle(s));
    setDoc(restyle(album.pages[page], s));
    toast(`Page ${page + 1} is now ${s.name}`);
  };
  const restart = async () => {
    if (await askConfirm({ title: "Start a different book?", body: "This book goes, with all its pages. Your photos stay in the studio, and you can undo until you close the tab.", action: "Start over", danger: true })) setAlbum(null);
  };
  return (
    <>
      <Group title={`Page ${page + 1} of ${total}`}>
        <div className="flex items-center justify-between gap-1 rounded-lg bg-paper/80">
          <IconButton label="Move page earlier" icon={ArrowLeft} disabled={page === 0} onClick={() => movePage(page, -1)} className="[&[data-tip]::after]:left-0 [&[data-tip]::after]:translate-x-0" />
          <IconButton label="Move page later" icon={ArrowRight} disabled={page === total - 1} onClick={() => movePage(page, 1)} />
          <IconButton label="Duplicate page" icon={Copy} disabled={total >= MAX_PAGES} onClick={() => duplicatePage(page)} />
          <IconButton label="Delete page" icon={Trash2} tipSide="right" disabled={total < 2} onClick={() => { removePage(page); toast(`Page ${page + 1} deleted. Undo brings it back.`); }} />
        </div>
      </Group>
      <Group title={`Page styles (${PAGE_STYLES.length})`}>
        <Segmented<Mode> label="What a style does" value={mode} onChange={(m) => usePagesUi.setState({ mode: m })} options={[{ value: "add", label: "Add a new page" }, { value: "change", label: "Change this page" }]} />
        <p className="mt-2 text-[0.95rem] text-bark">{mode === "add" ? "Tap a style to add it after this page." : "Tap a style to redo this page. Its photos move into the new layout; its text and stickers are replaced."}</p>
        <div role="radiogroup" aria-label="Style group" className="no-scroll -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5">
          {(["All", ...STYLE_GROUPS] as const).map((g) => (
            <button key={g} type="button" role="radio" aria-checked={g === group} onClick={() => usePagesUi.setState({ group: g })} className={cx("min-h-10 shrink-0 rounded-md px-3 transition-colors", g === group ? "bg-ink text-leaf" : "bg-paper hover:bg-sand")}>{g}</button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-x-2.5 gap-y-3.5">
          {PAGE_STYLES.map((s, i) => (group === "All" || s.group === group) && (
            <button key={s.id} type="button" onClick={() => pick(s)} aria-label={mode === "add" ? `Add ${s.name}` : `Change to ${s.name}`} className="group text-left text-[0.95rem] leading-tight">
              <StylePreview style={s} index={i} className="mb-1.5 shadow-card transition-[translate] duration-150 group-hover:-translate-y-0.5" />
              {s.name}
            </button>
          ))}
          <button type="button" onClick={() => (mode === "add" ? addPage(blankPage()) : setDoc(blankPage()))} className="text-left text-[0.95rem] leading-tight"><span className="fibre mb-1.5 block aspect-[1200/1697] border border-dashed border-bark/50 bg-paper" />Blank page</button>
        </div>
      </Group>
      <Group title="Book">
        <label htmlFor="book-title" className="mb-1 block">Title</label>
        <input id="book-title" className="field" maxLength={60} value={album.title} onChange={(e) => patchAlbum({ title: e.target.value }, "title")} />
        <p className="mt-1.5 text-[0.95rem] text-bark">Names your downloads. To change the words on the cover, tap them on the page.</p>
        <Button variant="quiet" small className="mt-3" onClick={restart}>Start a different book</Button>
      </Group>
    </>
  );
}
