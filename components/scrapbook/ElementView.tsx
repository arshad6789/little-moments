"use client";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { isSlot, type El } from "@/lib/scrapbook/types";
import { pictureSource } from "@/lib/scrapbook/pictures";
import { pictureRect } from "@/lib/scrapbook/picture";
import { effectFonts } from "@/lib/scrapbook/text";
import { drawElement, elementHeight, pagePhoto } from "@/lib/scrapbook/render";
import { loadFont } from "@/lib/print/fonts";
import { usePrint } from "@/lib/print/usePrint";
import { ctx2d } from "@/lib/utils";
import { usePhotoFinder } from "./usePhotoFinder";

/** Page units around an element, so its shadow isn't cut off. */
const PAD = 44;
export const padFor = (el: El) => (el.type === "text" ? Math.max(PAD, el.size * 0.95) : el.type === "picture" ? Math.max(PAD, Math.min(el.w, el.h) * 0.08) : PAD);

/** One item on the page. Moving and rotating only touch CSS; the canvas redraws when its look changes. */
export const ElementView = memo(function ElementView({ el, scale }: { el: El; scale: number }) {
  const find = usePhotoFinder();
  const ref = useRef<HTMLCanvasElement>(null);
  const [fonts, setFonts] = useState(0);
  const pad = padFor(el);
  const base = isSlot(el) ? find(el.photoId) : undefined;
  const format = el.type === "photo" ? el.format : undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const photo = useMemo(() => (el.type === "photo" ? pagePhoto(el, find) : undefined), [base, format]);
  const { canvas: print } = usePrint(photo, 900);
  const look = el.type === "picture" ? el.look : null;
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!look || !base) return setPicture(null);
    let live = true;
    pictureSource(base, look, "preview").then((c) => live && setPicture(c), () => {});
    return () => { live = false; };
  }, [base, look]);
  const image = el.type === "picture" ? picture : print;
  const h = elementHeight(el, find);
  const drawn = JSON.stringify({ ...el, x: 0, y: 0, rot: 0 });

  useEffect(() => {
    if (el.type === "text") Promise.all([el.font, ...effectFonts(el.effect)].map(loadFont)).then(() => setFonts((n) => n + 1));
    if (el.type === "sticker" && el.text !== undefined) Promise.all((["caveat", "caslon", "poppins", "anton"] as const).map(loadFont)).then(() => setFonts((n) => n + 1));
  }, [el.type === "text" && el.font, el.type === "text" && el.effect, el.type]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const k = scale * Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.round((el.w + pad * 2) * k));
    c.height = Math.max(1, Math.round((h + pad * 2) * k));
    const x = ctx2d(c);
    x.scale(k, k);
    x.translate(el.w / 2 + pad, h / 2 + pad);
    drawElement(x, el, find, image && { image, width: image.width, height: image.height });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawn, h, scale, image, photo, base, fonts]);

  const hole = el.type === "picture" ? pictureRect(el.frame, el.w, h) : null;
  const name = isSlot(el) ? (base ? `Photo ${base.name}` : "Empty photo frame") : el.type === "text" ? `Text: ${el.text}` : "Decoration";
  return (
    <div data-el={el.id} role="img" aria-label={name} className="absolute left-0 top-0 cursor-move"
      style={{ width: el.w * scale, height: h * scale, transform: `translate(${(el.x - el.w / 2) * scale}px, ${(el.y - h / 2) * scale}px) rotate(${el.rot}deg)` }}>
      <canvas ref={ref} aria-hidden className="pointer-events-none absolute max-w-none" style={{ left: -pad * scale, top: -pad * scale, width: (el.w + pad * 2) * scale, height: (h + pad * 2) * scale }} />
      {isSlot(el) && !base && <span style={{ left: hole ? (el.w / 2 + hole.x + hole.w / 2) * scale : "50%", top: hole ? (h / 2 + hole.y + hole.h / 2) * scale : "44%" }} className="pointer-events-none absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-leaf/90 text-ink"><Plus size={20} aria-hidden /></span>}
    </div>
  );
});
