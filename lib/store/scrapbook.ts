import { create } from "zustand";
import type { Album, Doc, El, PageSize } from "@/lib/scrapbook/types";
import { MAX_PAGES, PAGE_SIZES } from "@/lib/scrapbook/types";
import { clamp, uid } from "@/lib/utils";
import { persist } from "./persist";

const HISTORY = 80;

/** The scrapbook is one loose page; the book is an album of them. Both use the same page editor. */
export type Workspace = "page" | "book";
interface Snapshot {
  single: Doc | null;
  album: Album | null;
  page: number;
}
interface BookState extends Snapshot {
  ready: boolean;
  workspace: Workspace | null;
  /** The page being edited, whichever workspace is open. */
  doc: Doc | null;
  selected: string | null;
  /** The picture whose photo is being moved inside its frame. */
  cropping: string | null;
  past: Snapshot[];
  future: Snapshot[];
}

export const useBook = create<BookState>(() => ({
  ready: false, workspace: null, single: null, album: null, page: 0, doc: null, selected: null, cropping: null, past: [], future: [],
}));
interface Saved { doc: Doc | null; album?: Album | null; page?: number }
export const hydrateBook = persist(
  useBook,
  "book",
  (s): Saved => ({ doc: s.single, album: s.album, page: s.page }),
  (v) => ({ single: v.doc, album: v.album ?? null, page: v.page ?? 0 }),
);

const { getState: get, setState: set } = useBook;
const shot = (s: BookState): Snapshot => ({ single: s.single, album: s.album, page: s.page });
const docOf = (w: Workspace | null, s: Snapshot) => (w === "book" ? (s.album?.pages[s.page] ?? null) : s.single);

export function openWorkspace(workspace: Workspace) {
  const s = get();
  if (s.workspace === workspace) return;
  lastKey = "";
  set({ workspace, doc: docOf(workspace, s), selected: null, cropping: null, past: [], future: [] });
}

let lastKey = "";
let lastAt = 0;

/**
 * Every change goes through here so it can be undone. Changes that share a
 * `gesture` (one drag, one slider pull) collapse into a single undo step.
 */
function commit(change: Partial<Snapshot>, gesture?: string, selected: string | null = get().selected) {
  const s = get();
  const now = Date.now();
  const merge = !!gesture && gesture === lastKey && (gesture.startsWith("drag:") || now - lastAt < 900);
  lastKey = gesture ?? "";
  lastAt = now;
  const next = { ...shot(s), ...change };
  set({
    ...next,
    doc: docOf(s.workspace, next),
    selected,
    cropping: selected === s.selected ? s.cropping : null,
    future: [],
    past: merge ? s.past : [...s.past.slice(-HISTORY + 1), shot(s)],
  });
}
function commitDoc(doc: Doc | null, gesture?: string, selected?: string | null) {
  const { workspace, album, page } = get();
  if (workspace !== "book") return commit({ single: doc }, gesture, selected);
  if (album && doc) commit({ album: { ...album, pages: album.pages.map((p, i) => (i === page ? doc : p)) } }, gesture, selected);
}

function travel(from: "past" | "future") {
  const s = get();
  const target = from === "past" ? s.past.at(-1) : s.future[0];
  if (!target) return;
  lastKey = "";
  set({
    ...target,
    doc: docOf(s.workspace, target),
    past: from === "past" ? s.past.slice(0, -1) : [...s.past, shot(s)],
    future: from === "past" ? [shot(s), ...s.future] : s.future.slice(1),
    selected: null,
    cropping: null,
  });
}
export const undo = () => travel("past");
export const redo = () => travel("future");

export const select = (id: string | null) => get().selected !== id && set({ selected: id, cropping: null });
export const setCropping = (id: string | null) => set({ cropping: id });

// ---------- one page ----------
export const setDoc = (doc: Doc | null) => commitDoc(doc, undefined, null);
export const blankDoc = (size: PageSize): Doc => ({ size, background: "cream", els: [], name: "Scrapbook" });

export function patchDoc(p: Partial<Doc>, gesture?: string) {
  const { doc } = get();
  if (doc) commitDoc({ ...doc, ...p }, gesture);
}

/** Changing the page shape keeps every element at the same relative spot. */
export function resizePage(size: PageSize) {
  const { doc } = get();
  if (!doc || doc.size === size) return;
  const a = PAGE_SIZES[doc.size], b = PAGE_SIZES[size];
  commitDoc({ ...doc, size, els: doc.els.map((e) => ({ ...e, x: (e.x / a.w) * b.w, y: (e.y / a.h) * b.h })) });
}

export function patchEl(id: string, p: Partial<El>, gesture?: string) {
  const { doc } = get();
  if (doc) commitDoc({ ...doc, els: doc.els.map((e) => (e.id === id ? ({ ...e, ...p } as El) : e)) }, gesture);
}

type NewEl<T> = T extends El ? Omit<T, "id"> : never;
export function addEl(el: NewEl<El>) {
  const { doc } = get();
  if (!doc) return;
  const full = { ...el, id: uid() } as El;
  commitDoc({ ...doc, els: [...doc.els, full] }, undefined, full.id);
}

export function removeEl(id: string) {
  const { doc } = get();
  if (doc) commitDoc({ ...doc, els: doc.els.filter((e) => e.id !== id) }, undefined, null);
}

export function duplicateEl(id: string) {
  const { doc } = get();
  const el = doc?.els.find((e) => e.id === id);
  if (!doc || !el) return;
  const copy = { ...el, id: uid(), x: el.x + 40, y: el.y + 40, ...(el.type === "picture" ? { lock: false } : {}) } as El;
  commitDoc({ ...doc, els: [...doc.els, copy] }, undefined, copy.id);
}

export function reorder(id: string, to: "forward" | "backward" | "front" | "back") {
  const { doc } = get();
  if (!doc) return;
  const i = doc.els.findIndex((e) => e.id === id);
  const last = doc.els.length - 1;
  const j = to === "front" ? last : to === "back" ? 0 : to === "forward" ? Math.min(last, i + 1) : Math.max(0, i - 1);
  if (i < 0 || i === j) return;
  const els = [...doc.els];
  els.splice(j, 0, ...els.splice(i, 1));
  commitDoc({ ...doc, els });
}

// ---------- the whole book ----------
export const setAlbum = (album: Album | null) => commit({ album, page: 0 }, undefined, null);
export function patchAlbum(p: Partial<Album>, gesture?: string) {
  const { album } = get();
  if (album) commit({ album: { ...album, ...p } }, gesture);
}

/** Turning to another page isn't an edit, so it doesn't fill the undo list. */
export function goToPage(i: number) {
  const { album, page } = get();
  if (!album) return;
  const to = clamp(i, 0, album.pages.length - 1);
  if (to === page) return;
  lastKey = "";
  set({ page: to, doc: album.pages[to], selected: null, cropping: null });
}

const freshIds = (d: Doc): Doc => ({ ...d, els: d.els.map((e) => ({ ...e, id: uid() })) });
export function insertPage(doc: Doc, at: number) {
  const { album } = get();
  if (!album || album.pages.length >= MAX_PAGES) return false;
  const pages = [...album.pages];
  pages.splice(at, 0, doc);
  commit({ album: { ...album, pages }, page: at }, undefined, null);
  return true;
}
export function duplicatePage(i: number) {
  const { album } = get();
  return album ? insertPage(freshIds(album.pages[i]), i + 1) : false;
}
export function removePage(i: number) {
  const { album, page } = get();
  if (!album || album.pages.length < 2) return;
  const pages = album.pages.filter((_, n) => n !== i);
  commit({ album: { ...album, pages }, page: clamp(page > i ? page - 1 : page, 0, pages.length - 1) }, undefined, null);
}
export function movePage(i: number, by: -1 | 1) {
  const { album } = get();
  const j = i + by;
  if (!album || j < 0 || j >= album.pages.length) return;
  const pages = [...album.pages];
  [pages[i], pages[j]] = [pages[j], pages[i]];
  commit({ album: { ...album, pages }, page: j }, undefined, null);
}

/** Every page on file, open or not. Used to warn before a photo is removed. */
export const allPages = () => {
  const { single, album } = get();
  return [...(single ? [single] : []), ...(album?.pages ?? [])];
};
