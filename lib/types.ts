export type FormatId = "mini" | "square" | "wide" | "polaroid";
export type PresetId = "original" | "warm" | "pastel" | "retro" | "flash" | "nostalgic";

/** Slider values. All run -100..100 or 0..100, with 0 meaning "no change". */
export interface Adjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  exposure: number;
  fade: number;
  grain: number;
  vignette: number;
  sharpness: number;
}
export type AdjustKey = keyof Adjustments;

export interface Crop {
  /** 1 fills the picture area exactly; lower values reveal the whole photo. */
  zoom: number;
  /** -1 aligns the left/top edge, 0 centres, 1 aligns the right/bottom edge. */
  x: number;
  y: number;
  /** Quarter turns clockwise. */
  rotate: number;
}

export type FrameColor = "white" | "cream" | "ivory";
export interface FrameSettings {
  color: FrameColor;
  /** Multiplier on the real film's side and top borders. */
  thickness: number;
  /** Multiplier on the real film's bottom border. */
  bottom: number;
  /** Millimetres. */
  radius: number;
  texture: number;
  grain: number;
  shadow: number;
}

export type FontId = "caveat" | "reenie" | "homemade" | "belle" | "nothing" | "shadows" | "caslon"
  | "abril" | "limelight" | "anton" | "shrikhand" | "pacifico" | "sacramento" | "marker" | "poppins" | "typewriter";
export type Align = "left" | "center" | "right";
export type DateStyle = "written" | "stamp";

export interface CaptionSettings {
  text: string;
  font: FontId;
  size: number;
  align: Align;
  color: string;
  dateOn: boolean;
  /** yyyy-mm-dd */
  date: string;
  dateStyle: DateStyle;
}

export interface PrintSettings {
  format: FormatId;
  preset: PresetId;
  adjust: Adjustments;
  crop: Crop;
  frame: FrameSettings;
  caption: CaptionSettings;
}

export interface Photo {
  id: string;
  name: string;
  /** Pixel size of the original after EXIF rotation. */
  width: number;
  height: number;
  /** Set only for the bundled sample photos. */
  src?: string;
  /** Goes up each time the picture itself is replaced. */
  rev?: number;
  settings: PrintSettings;
}
