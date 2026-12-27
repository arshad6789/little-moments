"use client";
import { useCallback } from "react";
import { usePhotos } from "@/lib/store/photos";
import type { FindPhoto } from "@/lib/scrapbook/render";

export function usePhotoFinder(): FindPhoto {
  const photos = usePhotos((s) => s.photos);
  return useCallback((id) => (id ? photos.find((p) => p.id === id) : undefined), [photos]);
}
export const findPhoto: FindPhoto = (id) => (id ? usePhotos.getState().photos.find((p) => p.id === id) : undefined);
