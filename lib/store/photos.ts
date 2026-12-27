import { create } from "zustand";
import type { FormatId, Photo, PresetId, PrintSettings } from "@/lib/types";
import { defaultSettings, suggestFormat, type SampleId, samplePhoto } from "@/lib/print/defaults";
import { decode, dropFile, putFile, saveSmall } from "@/lib/print/source";
import { uid } from "@/lib/utils";
import { presetById } from "@/lib/film/presets";
import { persist } from "./persist";
import { errorText, toast } from "./feedback";

export const MAX_PHOTOS = 150;
const MAX_BYTES = 40 * 1024 * 1024;
export const ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

interface PhotoState {
  ready: boolean;
  photos: Photo[];
  activeId: string | null;
  /** Upload progress, or null when idle. */
  loading: { done: number; total: number } | null;
  /** Film or format picked on another page, used for photos added from now on. */
  startWith: { preset?: PresetId; format?: FormatId };
}

export const usePhotos = create<PhotoState>(() => ({ ready: false, photos: [], activeId: null, loading: null, startWith: {} }));

export const hydratePhotos = persist(
  usePhotos,
  "photos",
  (s) => ({ photos: s.photos, activeId: s.activeId }),
  (saved) => saved,
);

const { getState: get, setState: set } = usePhotos;

function startSettings(w: number, h: number) {
  const { preset, format } = get().startWith;
  const s = defaultSettings(format ?? suggestFormat(w, h));
  return preset ? { ...s, preset, adjust: { ...presetById(preset).adjust } } : s;
}

/** Trust the file's first bytes, not its name. */
async function checkFile(f: File) {
  const b = new Uint8Array(await f.slice(0, 12).arrayBuffer());
  const jpg = b[0] === 0xff && b[1] === 0xd8;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const webp = b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45;
  if (!jpg && !png && !webp) throw new Error(`"${f.name}" isn't a JPG, PNG or WebP photo.`);
  if (f.size > MAX_BYTES) throw new Error(`"${f.name}" is over 40 MB. Save a smaller copy and try again.`);
}

async function readPhoto(f: File, id: string) {
  await checkFile(f);
  let d;
  try {
    d = await decode(f);
  } catch {
    throw new Error(`"${f.name}" couldn't be opened. The file may be damaged.`);
  }
  const { width, height } = d;
  const saved = await putFile(id, f);
  await saveSmall(id, d.image, width, height);
  d.close();
  return { width, height, saved };
}

export async function addFiles(files: Iterable<File>): Promise<Photo[]> {
  const room = MAX_PHOTOS - get().photos.length;
  let list = [...files];
  if (!list.length || get().loading) return [];
  if (list.length > room) {
    toast(`Little Moments holds ${MAX_PHOTOS} photos at a time. ${room ? `Adding the first ${room}.` : "Remove some to add more."}`, "error");
    list = list.slice(0, room);
    if (!list.length) return [];
  }
  const added: Photo[] = [];
  let unsaved = false;
  set({ loading: { done: 0, total: list.length } });
  for (const f of list) {
    try {
      const id = uid();
      const { width, height, saved } = await readPhoto(f, id);
      unsaved ||= !saved;
      const photo: Photo = { id, name: f.name, width, height, settings: startSettings(width, height) };
      added.push(photo);
      set((s) => ({ photos: [...s.photos, photo], activeId: added.length === 1 ? id : s.activeId }));
    } catch (e) {
      toast(errorText(e), "error");
    }
    set((s) => ({ loading: s.loading && { ...s.loading, done: s.loading.done + 1 } }));
  }
  set({ loading: null });
  if (unsaved) toast("This browser won't store photos, so download your work before closing the tab.", "error");
  else if (added.length) toast(added.length === 1 ? "Photo added" : `${added.length} photos added`);
  return added;
}

export async function addSample(id: SampleId) {
  const p = { ...samplePhoto(id), id: uid() };
  p.name = `Sample ${id}`;
  p.settings = startSettings(p.width, p.height);
  set((s) => ({ photos: [...s.photos, p], activeId: p.id }));
  return p;
}

/** Swaps the picture but keeps its film, frame, caption and place in the scrapbook. */
export async function replacePhoto(id: string, f: File) {
  set({ loading: { done: 0, total: 1 } });
  try {
    const { width, height } = await readPhoto(f, id);
    set((s) => ({
      photos: s.photos.map((p) =>
        p.id === id
          ? { id, name: f.name, width, height, rev: (p.rev ?? 0) + 1, settings: { ...p.settings, crop: { zoom: 1, x: 0, y: 0, rotate: 0 } } }
          : p,
      ),
    }));
    toast("Photo replaced");
  } catch (e) {
    toast(errorText(e), "error");
  } finally {
    set({ loading: null });
  }
}

export function removePhoto(id: string) {
  set((s) => {
    const i = s.photos.findIndex((p) => p.id === id);
    const photos = s.photos.filter((p) => p.id !== id);
    return { photos, activeId: s.activeId === id ? (photos[Math.min(i, photos.length - 1)]?.id ?? null) : s.activeId };
  });
  dropFile(id);
}

export function clearPhotos() {
  get().photos.forEach((p) => dropFile(p.id));
  set({ photos: [], activeId: null });
}

export const setActive = (id: string) => set({ activeId: id });

export function updateSettings(id: string, fn: (s: PrintSettings) => Partial<PrintSettings>) {
  set((s) => ({ photos: s.photos.map((p) => (p.id === id ? { ...p, settings: { ...p.settings, ...fn(p.settings) } } : p)) }));
}

/** Everything except the crop, caption words and date, which belong to one photo. */
export function applyToAll(from: PrintSettings) {
  set((s) => ({
    photos: s.photos.map((p) => ({
      ...p,
      settings: {
        ...from,
        crop: p.settings.crop,
        caption: { ...from.caption, text: p.settings.caption.text, date: p.settings.caption.date, dateOn: p.settings.caption.dateOn },
      },
    })),
  }));
}
