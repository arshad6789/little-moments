import type { FormatId, FrameSettings, Photo, PrintSettings } from "@/lib/types";
import { presetById } from "@/lib/film/presets";

export const DEFAULT_FRAME: FrameSettings = { color: "white", thickness: 1, bottom: 1, radius: 1.4, texture: 28, grain: 35, shadow: 55 };
export const DEFAULT_CROP = { zoom: 1, x: 0, y: 0, rotate: 0 };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function defaultSettings(format: FormatId = "mini"): PrintSettings {
  return {
    format,
    preset: "original",
    adjust: { ...presetById("original").adjust },
    crop: { ...DEFAULT_CROP },
    frame: { ...DEFAULT_FRAME },
    caption: { text: "", font: "caveat", size: 100, align: "center", color: "#2f2a2b", dateOn: false, date: today(), dateStyle: "written" },
  };
}

/** Start each photo on the film that wastes the least of it. */
export const suggestFormat = (w: number, h: number): FormatId => (w / h > 1.2 ? "wide" : w / h > 0.88 ? "square" : "mini");

export const SAMPLES = {
  window: { w: 752, h: 496 }, boat: { w: 752, h: 496 }, street: { w: 752, h: 496 }, sails: { w: 496, h: 752 },
  pier: { w: 752, h: 496 }, island: { w: 752, h: 496 }, lighthouse: { w: 496, h: 752 }, headland: { w: 752, h: 496 },
  barn: { w: 752, h: 496 }, parrots: { w: 752, h: 496 }, river: { w: 752, h: 496 }, hats: { w: 752, h: 496 },
  door: { w: 752, h: 496 }, plane: { w: 752, h: 496 }, cottage: { w: 752, h: 496 }, coffee: { w: 600, h: 400 }, cat: { w: 451, h: 300 },
} as const;
export type SampleId = keyof typeof SAMPLES;

type Patch = Partial<Omit<PrintSettings, "crop" | "frame" | "caption">> & {
  crop?: Partial<PrintSettings["crop"]>;
  frame?: Partial<FrameSettings>;
  caption?: Partial<PrintSettings["caption"]>;
};

/** A bundled photo as a regular Photo, so page artwork goes through the real pipeline. */
export function samplePhoto(id: SampleId, patch: Patch = {}): Photo {
  const s = SAMPLES[id];
  const base = defaultSettings(patch.format ?? suggestFormat(s.w, s.h));
  const preset = patch.preset ?? base.preset;
  return {
    id: `sample-${id}`,
    name: id,
    width: s.w,
    height: s.h,
    src: `/samples/${id}.jpg`,
    settings: {
      ...base,
      preset,
      adjust: patch.adjust ?? { ...presetById(preset).adjust },
      crop: { ...base.crop, ...patch.crop },
      frame: { ...base.frame, ...patch.frame },
      caption: { ...base.caption, ...patch.caption },
    },
  };
}
