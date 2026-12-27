import type { AdjustKey, Adjustments, PresetId } from "@/lib/types";

type RGB = [number, number, number];

/** The part of a film's character that sliders can't express. */
export interface FilmLook {
  /** Dye crosstalk: how much each colour layer bleeds into the others. */
  matrix: [number, number, number, number, number, number, number, number, number];
  shadowTint: RGB;
  highlightTint: RGB;
  /** Light scattering inside the print around bright areas. */
  bloom: number;
  /** Instant film resolves far less detail than a phone sensor. */
  softness: number;
  /** Bright centre and darker surroundings from an on-camera flash. */
  flash: number;
}

export interface FilmPreset {
  id: PresetId;
  name: string;
  note: string;
  adjust: Adjustments;
  look: FilmLook;
}

const adj = (a: Partial<Adjustments>): Adjustments => ({
  brightness: 0, contrast: 0, saturation: 0, temperature: 0, exposure: 0,
  fade: 0, grain: 0, vignette: 0, sharpness: 0, ...a,
});

export const PRESETS: FilmPreset[] = [
  {
    id: "original",
    name: "Original Instax",
    note: "Natural colour, gentle highlights",
    adjust: adj({ brightness: 6, contrast: -4, saturation: 6, temperature: 8, exposure: 10, fade: 14, grain: 12, vignette: 16 }),
    look: {
      matrix: [0.94, 0.05, 0.01, 0.03, 0.94, 0.03, 0.02, 0.07, 0.91],
      shadowTint: [-0.012, 0.012, 0.022], highlightTint: [0.012, 0.006, -0.018],
      bloom: 0.22, softness: 0.4, flash: 0,
    },
  },
  {
    id: "warm",
    name: "Warm Vintage",
    note: "Late sun, faded shadows",
    adjust: adj({ brightness: 6, contrast: -8, saturation: -14, temperature: 36, exposure: 8, fade: 38, grain: 18, vignette: 20 }),
    look: {
      matrix: [0.92, 0.07, 0.01, 0.05, 0.91, 0.04, 0.05, 0.09, 0.86],
      shadowTint: [0.035, 0.004, -0.012], highlightTint: [0.025, 0.01, -0.045],
      bloom: 0.26, softness: 0.45, flash: 0,
    },
  },
  {
    id: "pastel",
    name: "Dreamy Pastel",
    note: "Airy, powdery, low contrast",
    adjust: adj({ brightness: 32, contrast: -26, saturation: 0, temperature: 4, exposure: 30, fade: 30, grain: 8, vignette: 0 }),
    look: {
      matrix: [0.9, 0.06, 0.04, 0.04, 0.9, 0.06, 0.03, 0.06, 0.91],
      shadowTint: [0.0, 0.016, 0.045], highlightTint: [0.028, -0.006, 0.008],
      bloom: 0.42, softness: 0.6, flash: 0,
    },
  },
  {
    id: "retro",
    name: "Retro Film",
    note: "Visible grain, washed colour",
    adjust: adj({ brightness: 2, contrast: -10, saturation: -20, temperature: 16, exposure: 6, fade: 30, grain: 52, vignette: 18 }),
    look: {
      matrix: [0.9, 0.09, 0.01, 0.05, 0.92, 0.03, 0.03, 0.12, 0.85],
      shadowTint: [-0.008, 0.026, 0.012], highlightTint: [0.02, 0.014, -0.03],
      bloom: 0.18, softness: 0.4, flash: 0,
    },
  },
  {
    id: "flash",
    name: "Soft Flash",
    note: "Party flash, creamy highlights",
    adjust: adj({ brightness: 8, contrast: 6, saturation: 4, temperature: -4, exposure: 34, fade: 12, grain: 12, vignette: 26 }),
    look: {
      matrix: [0.94, 0.05, 0.01, 0.03, 0.95, 0.02, 0.01, 0.05, 0.94],
      shadowTint: [-0.01, 0.006, 0.026], highlightTint: [0.012, 0.004, -0.008],
      bloom: 0.4, softness: 0.45, flash: 0.3,
    },
  },
  {
    id: "nostalgic",
    name: "Nostalgic",
    note: "Muted, warm light, dark corners",
    adjust: adj({ brightness: 4, contrast: 6, saturation: -36, temperature: 22, exposure: 4, fade: 28, grain: 34, vignette: 50 }),
    look: {
      matrix: [0.9, 0.08, 0.02, 0.06, 0.9, 0.04, 0.06, 0.1, 0.84],
      shadowTint: [0.012, 0.01, 0.014], highlightTint: [0.04, 0.014, -0.05],
      bloom: 0.24, softness: 0.5, flash: 0,
    },
  },
];

export const presetById = (id: PresetId) => PRESETS.find((p) => p.id === id) ?? PRESETS[0];

export const ADJUSTMENTS: { key: AdjustKey; label: string; min: number; tip: string }[] = [
  { key: "exposure", label: "Exposure", min: -100, tip: "How much light reached the film" },
  { key: "brightness", label: "Brightness", min: -100, tip: "Lifts or lowers the midtones" },
  { key: "contrast", label: "Contrast", min: -100, tip: "Difference between light and dark" },
  { key: "saturation", label: "Saturation", min: -100, tip: "Strength of colour" },
  { key: "temperature", label: "Temperature", min: -100, tip: "Cool blue to warm amber" },
  { key: "fade", label: "Fade", min: 0, tip: "Milky shadows, like an old print" },
  { key: "grain", label: "Grain", min: 0, tip: "Film speckle, strongest in midtones" },
  { key: "vignette", label: "Vignette", min: 0, tip: "Darkens the corners" },
  { key: "sharpness", label: "Sharpness", min: -100, tip: "Below zero softens like a plastic lens" },
];
