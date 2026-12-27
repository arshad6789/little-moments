"use client";
import { create } from "zustand";
import { usePhotos, updateSettings } from "@/lib/store/photos";
import type { PrintSettings } from "@/lib/types";

export type StudioTab = "format" | "film" | "adjust" | "frame" | "caption" | "download";

/** Interface state, kept outside the panels so switching tabs or pages never resets it. */
export const useStudioUi = create<{ tab: StudioTab; compare: boolean }>(() => ({ tab: "format", compare: false }));

export const useActivePhoto = () => usePhotos((s) => s.photos.find((p) => p.id === s.activeId) ?? null);

/** Changes the photo being edited. */
export function edit(fn: (s: PrintSettings) => Partial<PrintSettings>) {
  const id = usePhotos.getState().activeId;
  if (id) updateSettings(id, fn);
}
