"use client";
import { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { ACCEPT, addFiles, addSample, usePhotos } from "@/lib/store/photos";
import { presetById } from "@/lib/film/presets";
import { formatById } from "@/lib/print/formats";
import { Button } from "@/components/ui/Button";

export function UploadZone() {
  const input = useRef<HTMLInputElement>(null);
  const { loading, startWith } = usePhotos();
  return (
    <div className="grid grow place-items-center p-5">
      <div className="w-full max-w-sm rounded-[4px] bg-[#fbfaf6] p-4 pb-7 shadow-card sm:p-5 sm:pb-8">
        <button type="button" onClick={() => input.current?.click()} className="waiting grid aspect-[5/4] w-full place-items-center rounded-[2px] text-ink shadow-[inset_0_2px_4px_rgb(40_26_14/0.3)] transition-[filter] hover:brightness-105 sm:aspect-square">
          <span className="flex flex-col items-center gap-3">
            <ImagePlus size={38} strokeWidth={1.4} aria-hidden />
            <span className="font-semibold">{loading ? `Loading ${Math.min(loading.done + 1, loading.total)} of ${loading.total}` : "Choose photos"}</span>
          </span>
        </button>
        <h1 className="mt-5 text-center font-display text-3xl">Start with a photo</h1>
        <p className="mt-1 text-center text-bark">
          Choose or drop JPG, PNG or WebP files. They stay on your device.
          {(startWith.preset || startWith.format) && ` New photos will start on ${[startWith.format && formatById(startWith.format).name, startWith.preset && presetById(startWith.preset).name].filter(Boolean).join(" with ")}.`}
        </p>
        <div className="mt-4 text-center">
          <Button variant="quiet" small onClick={() => addSample("lighthouse")}>Try a sample photo</Button>
        </div>
        <input ref={input} type="file" accept={ACCEPT} multiple hidden data-testid="upload" onChange={(e) => { if (e.target.files) addFiles([...e.target.files]); e.target.value = ""; }} />
      </div>
    </div>
  );
}
