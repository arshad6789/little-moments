"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCw, Scaling } from "lucide-react";
import type { Crop } from "@/lib/types";
import type { Doc } from "@/lib/scrapbook/types";
import { PAGE_SIZES } from "@/lib/scrapbook/types";
import { drawBackground } from "@/lib/scrapbook/backgrounds";
import { elementHeight } from "@/lib/scrapbook/render";
import { pictureRect } from "@/lib/scrapbook/picture";
import { cropGeometry } from "@/lib/print/crop";
import { patchEl, select, setCropping, useBook } from "@/lib/store/scrapbook";
import { clamp, ctx2d, makeCanvas, uid } from "@/lib/utils";
import { CanvasView } from "@/components/ui/CanvasView";
import { scaleEl } from "./actions";
import { ElementView } from "./ElementView";
import { usePhotoFinder } from "./usePhotoFinder";

type Pt = { x: number; y: number };
interface Gesture {
  key: string;
  id: string;
  mode: "move" | "resize" | "rotate" | "pinch" | "pan";
  start: Pt;
  el: { x: number; y: number; w: number; h?: number; size?: number; rot: number; crop?: Crop };
  /** Distance and angle at the start of a resize, rotation or pinch. */
  dist: number;
  angle: number;
}
const between = (a: Pt, b: Pt) => ({ dist: Math.max(8, Math.hypot(b.x - a.x, b.y - a.y)), angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } });
/** Settles onto straight when it is nearly straight. */
const settle = (deg: number) => {
  let d = ((((deg + 180) % 360) + 360) % 360) - 180;
  for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(d - s) < 2.5) d = s;
  return Math.round(d * 10) / 10;
};

export function PageStage({ doc }: { doc: Doc }) {
  const selected = useBook((s) => s.selected);
  const cropping = useBook((s) => s.cropping);
  const find = usePhotoFinder();
  const box = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const page = PAGE_SIZES[doc.size];
  const scale = Math.max(0, Math.min(room.w / page.w, room.h / page.h));

  useEffect(() => {
    const o = new ResizeObserver(([e]) => setRoom({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);

  const paper = useMemo(() => {
    if (!scale) return null;
    const k = scale * Math.min(2, window.devicePixelRatio || 1);
    const c = makeCanvas(page.w * k, page.h * k);
    const x = ctx2d(c);
    x.scale(k, k);
    drawBackground(x, doc.background, page.w, page.h, doc.tint);
    return c;
  }, [doc.background, doc.tint, page, scale]);

  // ---- pointer gestures, all captured by the stage ----
  const points = useRef(new Map<number, Pt>());
  const gesture = useRef<Gesture | null>(null);
  const at = (e: React.PointerEvent): Pt => {
    const r = pageRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  const snapshot = (id: string) => {
    const el = useBook.getState().doc?.els.find((e) => e.id === id);
    return el && { x: el.x, y: el.y, w: el.w, h: el.type === "sticker" || el.type === "picture" ? el.h : undefined, crop: el.type === "picture" ? el.crop : undefined, size: el.type === "text" ? el.size : undefined, rot: el.rot };
  };
  const begin = (id: string, mode: Gesture["mode"], start: Pt, ref?: { dist: number; angle: number }) => {
    const el = snapshot(id);
    if (!el) return;
    const r = ref ?? between(el, start);
    gesture.current = { key: `drag:${uid()}`, id, mode, start, el, dist: r.dist, angle: r.angle };
  };

  /** Dragging a picture that is fixed in the layout, or being cropped, moves the photo inside it. */
  const pans = (id: string) => {
    const s = useBook.getState();
    const el = s.doc?.els.find((e) => e.id === id);
    return el?.type === "picture" && (el.lock || s.cropping === id);
  };
  const panPhoto = (g: Gesture, dx: number, dy: number, zoom: number) => {
    const el = useBook.getState().doc?.els.find((e) => e.id === g.id);
    const photo = el?.type === "picture" ? find(el.photoId) : undefined;
    if (el?.type !== "picture" || !photo || !g.el.crop) return;
    const a = (-el.rot * Math.PI) / 180, ux = dx * Math.cos(a) - dy * Math.sin(a), uy = dx * Math.sin(a) + dy * Math.cos(a);
    const r = pictureRect(el.frame, el.w, el.h);
    const min = cropGeometry(photo.width, photo.height, g.el.crop, r.w, r.h).minZoom;
    const crop = { ...g.el.crop, zoom: clamp(Math.max(g.el.crop.zoom, min) * zoom, min, 4) };
    const c = cropGeometry(photo.width, photo.height, crop, r.w, r.h);
    const slide = (v: number, d: number, slack: number) => (Math.abs(slack) < 0.5 ? v : clamp(v + d / (slack / 2), -1, 1));
    patchEl(g.id, { crop: { ...crop, x: slide(crop.x, ux, r.w - c.dw), y: slide(crop.y, uy, r.h - c.dh) } }, g.key);
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    const p = at(e);
    points.current.set(e.pointerId, p);
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = useBook.getState().selected;
    if (points.current.size === 2 && now) {
      const [a, b] = [...points.current.values()];
      const r = between(a, b);
      begin(now, "pinch", r.mid, r);
      return;
    }
    if (points.current.size > 1) return;
    const t = e.target as HTMLElement;
    const handle = t.closest<HTMLElement>("[data-handle]")?.dataset.handle as "resize" | "rotate" | undefined;
    if (handle && now) return begin(now, handle, p);
    const id = t.closest<HTMLElement>("[data-el]")?.dataset.el ?? null;
    select(id);
    if (id) begin(id, pans(id) ? "pan" : "move", p);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!points.current.has(e.pointerId)) return;
    const p = at(e);
    points.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    const place = (dx: number, dy: number) => ({ x: clamp(g.el.x + dx, 0, page.w), y: clamp(g.el.y + dy, 0, page.h) });
    if (g.mode === "move") {
      const dx = p.x - g.start.x, dy = p.y - g.start.y;
      // Ignore the wobble of a tap.
      if (useBook.getState().doc?.els.find((x) => x.id === g.id)?.x === g.el.x && Math.hypot(dx, dy) * scale < 4) return;
      patchEl(g.id, place(dx, dy), g.key);
    } else if (g.mode === "pan") {
      const dx = p.x - g.start.x, dy = p.y - g.start.y;
      if (Math.hypot(dx, dy) * scale > 3) panPhoto(g, dx, dy, 1);
    } else if (g.mode === "resize") {
      scaleEl(g.id, between(g.el, p).dist / g.dist, g.el, g.key);
    } else if (g.mode === "rotate") {
      patchEl(g.id, { rot: settle(g.el.rot + between(g.el, p).angle - g.angle) }, g.key);
    } else if (points.current.size === 2) {
      const [a, b] = [...points.current.values()];
      const r = between(a, b);
      if (pans(g.id)) return panPhoto(g, r.mid.x - g.start.x, r.mid.y - g.start.y, r.dist / g.dist);
      scaleEl(g.id, r.dist / g.dist, g.el, g.key);
      patchEl(g.id, { ...place(r.mid.x - g.start.x, r.mid.y - g.start.y), rot: settle(g.el.rot + r.angle - g.angle) }, g.key);
    }
  };
  const onUp = (e: React.PointerEvent) => {
    points.current.delete(e.pointerId);
    gesture.current = null;
  };

  const sel = doc.els.find((e) => e.id === selected);
  const sh = sel ? elementHeight(sel, find) : 0;
  const pinned = sel?.type === "picture" && (sel.lock || cropping === sel.id);
  return (
    <div ref={box} className="relative min-h-0 min-w-0 grow touch-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-testid="page-stage"
      onDoubleClick={() => {
        if (sel?.type === "text") document.getElementById("text-content")?.focus();
        if (sel?.type === "picture" && !sel.lock && find(sel.photoId)) setCropping(cropping === sel.id ? null : sel.id);
      }}>
      <div ref={pageRef} data-testid="page" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: page.w * scale, height: page.h * scale }}>
        <div className="absolute inset-0 overflow-hidden rounded-[2px] shadow-[0_2px_3px_rgb(62_42_24/0.25),0_18px_40px_-12px_rgb(62_42_24/0.45)]">
          <CanvasView source={paper} className="absolute inset-0 size-full" />
          {scale > 0 && doc.els.map((el) => <ElementView key={el.id} el={el} scale={scale} />)}
        </div>
        {doc.els.length === 0 && <p className="pointer-events-none absolute inset-x-6 top-[40%] text-center font-hand text-2xl text-bark">An empty page. Add a photo to begin.</p>}
        {sel && (
          <div className={`pointer-events-none absolute left-0 top-0 border-ink ${pinned ? "border-[3px] shadow-[inset_0_0_0_2px_#fdfaf3]" : "border-[1.5px] border-dashed"}`}
            style={{ width: sel.w * scale + 8, height: sh * scale + 8, transform: `translate(${(sel.x - sel.w / 2) * scale - 4}px, ${(sel.y - sh / 2) * scale - 4}px) rotate(${sel.rot}deg)` }}>
            {!pinned && (["rotate", "resize"] as const).map((h) => (
              <span key={h} data-handle={h} title={h === "rotate" ? "Rotate" : "Resize"} className={`pointer-events-auto absolute grid size-11 place-items-center ${h === "rotate" ? "-right-[22px] -top-[22px] cursor-grab" : "-bottom-[22px] -right-[22px] cursor-nwse-resize"}`}>
                <span className="grid size-7 place-items-center rounded-full bg-ink text-leaf shadow">{h === "rotate" ? <RotateCw size={15} aria-hidden /> : <Scaling size={15} className="rotate-90" aria-hidden />}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
