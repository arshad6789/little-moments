"use client";
import { useId } from "react";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import type { CaptionSettings, Photo } from "@/lib/types";
import { CAPTION_FONTS, INKS } from "@/lib/print/fonts";
import { Group, Segmented, Slider, Swatches, Toggle } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";
import { edit } from "../useStudio";

export function CaptionPanel({ photo }: { photo: Photo }) {
  const id = useId();
  const c = photo.settings.caption;
  const set = (p: Partial<CaptionSettings>) => edit((s) => ({ caption: { ...s.caption, ...p } }));
  return (
    <>
      <Group title="Caption">
        <label htmlFor={id} className="sr-only">Caption text</label>
        <textarea id={id} rows={2} maxLength={120} className="field resize-none" placeholder="Kochi, December ’26 ♡" value={c.text} onChange={(e) => set({ text: e.target.value })} />
        <div role="radiogroup" aria-label="Handwriting" className="mt-3 grid grid-cols-2 gap-1.5">
          {CAPTION_FONTS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={f.id === c.font} onClick={() => set({ font: f.id })}
              className={cx("grid min-h-12 place-items-center overflow-hidden rounded-md px-2 leading-none transition-colors", f.id === c.font ? "bg-sand" : "bg-paper/60 hover:bg-sand/60")}
              style={{ fontFamily: `"${f.family}", cursive`, fontSize: 20 * f.scale }}>
              {f.name}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-4">
          <Slider label="Size" value={c.size} min={50} max={180} initial={100} format={(v) => `${v}%`} onChange={(size) => set({ size })} />
          <Segmented label="Alignment" value={c.align} onChange={(align) => set({ align })}
            options={[{ value: "left", name: "Left", label: <AlignLeft size={19} aria-hidden /> }, { value: "center", name: "Centre", label: <AlignCenter size={19} aria-hidden /> }, { value: "right", name: "Right", label: <AlignRight size={19} aria-hidden /> }]} />
          <Swatches label="Pen colour" value={c.color} options={INKS} onChange={(color) => set({ color })} />
        </div>
      </Group>
      <Group title="Date">
        <Toggle label="Show the date" checked={c.dateOn} onChange={(dateOn) => set({ dateOn })} />
        {c.dateOn && (
          <div className="mt-3 grid gap-3">
            <input type="date" aria-label="Date" className="field" value={c.date} onChange={(e) => e.target.value && set({ date: e.target.value })} />
            <Segmented label="Date style" value={c.dateStyle} onChange={(dateStyle) => set({ dateStyle })} options={[{ value: "written", label: "Handwritten" }, { value: "stamp", label: "Camera stamp" }]} />
          </div>
        )}
      </Group>
    </>
  );
}
