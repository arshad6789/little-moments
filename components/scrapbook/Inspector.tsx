"use client";
import Link from "next/link";
import { AlignCenter, AlignLeft, AlignRight, ArrowDownToLine, ArrowUpToLine, ChevronDown, ChevronUp, Copy, Move, PencilLine, Trash2 } from "lucide-react";
import { isSlot, type El, type PhotoEl, type PictureEl } from "@/lib/scrapbook/types";
import { FRAME_TINTS, FRAMES, LOOKS, pictureRect, SHAPES, usesShape } from "@/lib/scrapbook/picture";
import { EFFECTS } from "@/lib/scrapbook/text";
import { cropGeometry } from "@/lib/print/crop";
import type { FormatId } from "@/lib/types";
import { FORMATS } from "@/lib/print/formats";
import { FONTS, INKS } from "@/lib/print/fonts";
import { decoration } from "@/lib/scrapbook/decorations";
import { duplicateEl, patchEl, removeEl, reorder, select, setCropping, useBook } from "@/lib/store/scrapbook";
import { Button, buttonClass, IconButton } from "@/components/ui/Button";
import { Group, Segmented, Slider, Swatches, Toggle } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";
import { PhotoPicker } from "./PhotoPicker";
import { isShading, lookEverywhere, placePhoto, putPhoto, scaleEl } from "./actions";
import { findPhoto, usePhotoFinder } from "./usePhotoFinder";

function PhotoFields({ el }: { el: PhotoEl }) {
  const find = usePhotoFinder();
  const photo = find(el.photoId);
  return (
    <>
      {photo && (
        <Group title="Print">
          <Segmented<FormatId> label="Format on this page" value={el.format ?? photo.settings.format} onChange={(format) => patchEl(el.id, { format })}
            options={FORMATS.map((f) => ({ value: f.id, label: f.name.replace(/^(Instax|Classic) /, "") }))} />
          <Link href={`/studio?photo=${photo.id}`} className={cx(buttonClass("outline"), "mt-3 w-full")}><PencilLine size={18} aria-hidden />Edit film, crop and caption</Link>
        </Group>
      )}
    </>
  );
}

function Swap({ el, filled }: { el: PhotoEl | PictureEl; filled: boolean }) {
  return (
    <Group title={filled ? "Replace photo" : "Choose a photo for this frame"}>
      {filled ? <PhotoPicker current={el.photoId} label="Choose a new photo" onPick={(p) => putPhoto(el.id, p)} /> : <PhotoPicker onPick={(p) => placePhoto(p, el.id)} />}
    </Group>
  );
}

function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; name: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} onClick={() => onChange(o.id)} className={cx("min-h-10 rounded-md px-3 transition-colors", o.id === value ? "bg-ink text-leaf" : "bg-paper hover:bg-sand")}>{o.name}</button>
      ))}
    </div>
  );
}

function PictureFields({ el }: { el: PictureEl }) {
  const find = usePhotoFinder();
  const cropping = useBook((s) => s.cropping === el.id);
  const book = useBook((s) => s.workspace === "book");
  const shading = useBook((s) => { const els = s.doc?.els ?? []; return els.slice(els.findIndex((e) => e.id === el.id) + 1).find(isShading)?.id; });
  const photo = find(el.photoId);
  const r = pictureRect(el.frame, el.w, el.h);
  const min = photo ? cropGeometry(photo.width, photo.height, el.crop, r.w, r.h).minZoom : 1;
  const k = (name: string) => `${name}-${el.id}`;
  const setCrop = (c: Partial<PictureEl["crop"]>) => patchEl(el.id, { crop: { ...el.crop, ...c } }, k("crop"));
  return (
    <>
      {photo && (
        <Group title="Photo">
          <p className="-mt-2 mb-3 text-[0.95rem] text-bark">{el.lock || cropping ? "Drag on the page to move the photo inside its frame. Pinch to zoom." : "Double-tap the photo on the page, or use the button, to move it inside its frame."}</p>
          {!el.lock && <Button variant={cropping ? "primary" : "outline"} icon={Move} className="mb-3 w-full" onClick={() => setCropping(cropping ? null : el.id)}>{cropping ? "Finish moving photo" : "Move photo in frame"}</Button>}
          <Slider label="Zoom" value={Math.max(el.crop.zoom, min)} min={Math.floor(min * 100) / 100} max={4} step={0.01} initial={1} format={(v) => `${Math.round(v * 100)}%`} onChange={(zoom) => setCrop({ zoom })} />
          <div className="mt-3"><Segmented label="Photo colour" value={el.look} onChange={(look) => patchEl(el.id, { look })} options={LOOKS.map((l) => ({ value: l.id, label: l.name }))} /></div>
          <div className="mt-2 flex flex-wrap gap-1">
            <Button variant="quiet" small onClick={() => setCrop({ rotate: (el.crop.rotate + 1) % 4 })}>Turn photo</Button>
            <Button variant="quiet" small onClick={() => lookEverywhere(el.look)}>{book ? "Use this colour in the whole book" : "Use this colour on the page"}</Button>
            {shading && <Button variant="quiet" small onClick={() => select(shading)}>Change the shading on top</Button>}
          </div>
          {el.look === "film" && <Link href={`/studio?photo=${photo.id}`} className={cx(buttonClass("outline"), "mt-2 w-full")}><PencilLine size={18} aria-hidden />Choose its film in the studio</Link>}
        </Group>
      )}
      <Group title="Frame">
        <Chips label="Frame" value={el.frame} options={FRAMES} onChange={(frame) => patchEl(el.id, { frame, ...(frame === "player" ? { color: "#2a2422" } : frame === "camera" ? { color: "#a9a7a1" } : el.frame === "player" || el.frame === "camera" ? { color: "#ffffff" } : {}) })} />
        {usesShape(el.frame) && <div className="mt-4"><p className="mb-2">Shape</p><Chips label="Shape" value={el.shape} options={SHAPES} onChange={(shape) => patchEl(el.id, { shape })} /></div>}
        {el.frame !== "none" && el.frame !== "film" && <div className="mt-4"><p className="mb-2">Frame colour</p><Swatches label="Frame colour" value={el.color} options={FRAME_TINTS} onChange={(color) => patchEl(el.id, { color })} /></div>}
        <div className="mt-4 grid gap-2.5">
          <Slider label="Width" value={Math.round(el.w)} min={60} max={1300} onChange={(w) => patchEl(el.id, { w }, k("w"))} />
          <Slider label="Height" value={Math.round(el.h)} min={60} max={1750} onChange={(h) => patchEl(el.id, { h }, k("h"))} />
        </div>
        <Toggle label="Fix in place" hint="Dragging then moves the photo, not the frame" checked={!!el.lock} onChange={(lock) => patchEl(el.id, { lock })} />
      </Group>
    </>
  );
}

export function Inspector({ el, index, count }: { el: El; index: number; count: number }) {
  const g = (k: string) => `${k}-${el.id}`;
  const size = Math.round(el.w);
  const empty = isSlot(el) && !findPhoto(el.photoId);
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-1 rounded-lg bg-paper/80">
        <IconButton label="Bring forward" icon={ChevronUp} disabled={index === count - 1} onClick={() => reorder(el.id, "forward")} />
        <IconButton label="Send backward" icon={ChevronDown} disabled={index === 0} onClick={() => reorder(el.id, "backward")} />
        <IconButton label="Bring to front" icon={ArrowUpToLine} disabled={index === count - 1} onClick={() => reorder(el.id, "front")} />
        <IconButton label="Send to back" icon={ArrowDownToLine} disabled={index === 0} onClick={() => reorder(el.id, "back")} />
        <IconButton label="Duplicate" icon={Copy} onClick={() => duplicateEl(el.id)} />
        <IconButton label="Delete" icon={Trash2} tipSide="right" onClick={() => removeEl(el.id)} />
      </div>

      {isSlot(el) && <Swap el={el} filled={!empty} />}
      {el.type === "picture" && <PictureFields el={el} />}

      {el.type === "text" && (
        <Group title="Text">
          <textarea id="text-content" aria-label="Text" rows={3} maxLength={400} className="field resize-none" value={el.text} onChange={(e) => patchEl(el.id, { text: e.target.value }, g("text"))} />
          <div className="mt-3"><Chips label="Text style" value={el.effect ?? "none"} options={EFFECTS} onChange={(effect) => patchEl(el.id, { effect })} /></div>
          <div role="radiogroup" aria-label="Lettering" className="mt-3 grid grid-cols-2 gap-1.5">
            {FONTS.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={f.id === el.font} onClick={() => patchEl(el.id, { font: f.id })} className={cx("grid min-h-12 place-items-center overflow-hidden rounded-md px-2 leading-none", f.id === el.font ? "bg-sand" : "bg-paper/60 hover:bg-sand/60")} style={{ fontFamily: `"${f.family}", cursive`, fontSize: 20 * f.scale }}>{f.name}</button>
            ))}
          </div>
          <div className="mt-4 grid gap-4">
            <Slider label="Letter size" value={Math.round(el.size)} min={16} max={420} onChange={(v) => patchEl(el.id, { size: v }, g("size"))} />
            <Slider label="Line width" value={size} min={80} max={1600} step={10} onChange={(v) => patchEl(el.id, { w: v }, g("w"))} />
            <Slider label="Line spacing" value={el.leading ?? 1} min={0.7} max={2} step={0.05} initial={1} format={(v) => `${Math.round(v * 100)}%`} onChange={(leading) => patchEl(el.id, { leading }, g("lead"))} />
            <Segmented label="Alignment" value={el.align} onChange={(align) => patchEl(el.id, { align })} options={[{ value: "left", name: "Left", label: <AlignLeft size={19} aria-hidden /> }, { value: "center", name: "Centre", label: <AlignCenter size={19} aria-hidden /> }, { value: "right", name: "Right", label: <AlignRight size={19} aria-hidden /> }]} />
            <Swatches label="Ink" value={el.color} options={[{ name: "Brown ink", value: "#4a382c" }, ...INKS, { name: "Black", value: "#1d1918" }, { name: "White", value: "#fdfaf3" }, { name: "Pink", value: "#d9718f" }, { name: "Red", value: "#c4423f" }, { name: "Blue", value: "#4f7fc4" }, { name: "Gold", value: "#d6a441" }]} onChange={(color) => patchEl(el.id, { color })} />
          </div>
        </Group>
      )}

      {el.type === "sticker" && (
        <Group title={decoration(el.kind).name}>
          {el.text !== undefined && <input aria-label="Label text" maxLength={40} className="field mb-4" value={el.text} onChange={(e) => patchEl(el.id, { text: e.target.value }, g("label"))} />}
          <Swatches label="Colour" value={el.color} options={decoration(el.kind).colors.map((value, i) => ({ value, name: `Colour ${i + 1}` }))} onChange={(color) => patchEl(el.id, { color })} />
          {/^(tape|torn|gingham|graph|lined|bubble|scribble|veil|wash|rule)/.test(el.kind) && (
            <div className="mt-4 grid gap-2.5">
              <Slider label="Length" value={size} min={60} max={1500} step={5} onChange={(v) => patchEl(el.id, { w: v }, g("long"))} />
              {!el.kind.startsWith("tape") && <Slider label="Height" value={Math.round(el.h)} min={2} max={1750} step={1} onChange={(v) => patchEl(el.id, { h: v }, g("tall"))} />}
            </div>
          )}
        </Group>
      )}

      <Group title="Size and angle">
        <div className="grid gap-2.5">
          {el.type !== "text" && <Slider label="Size" value={size} min={24} max={1300} onChange={(v) => scaleEl(el.id, v / el.w, { w: el.w, h: el.type === "sticker" || el.type === "picture" ? el.h : undefined }, g("scale"))} />}
          <Slider label="Rotation" value={Math.round(el.rot)} min={-180} max={180} initial={0} format={(v) => `${v}°`} onChange={(rot) => patchEl(el.id, { rot }, g("rot"))} />
        </div>
      </Group>

      {el.type === "photo" && !empty && <PhotoFields el={el} />}
      <Button variant="outline" className="mb-4 mt-2 w-full" onClick={() => select(null)}>Done</Button>
    </>
  );
}
