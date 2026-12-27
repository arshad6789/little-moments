"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Crop, Photo } from "@/lib/types";
import { LiveFilm } from "@/lib/film/client";
import { cropGeometry, drawCropped } from "@/lib/print/crop";
import { loadFont } from "@/lib/print/fonts";
import { printLayout } from "@/lib/print/formats";
import { drawPrint, drawShadow, SHADOW_PAD } from "@/lib/print/render";
import { getPreview } from "@/lib/print/source";
import { clamp, ctx2d, makeCanvas } from "@/lib/utils";
import { errorText } from "@/lib/store/feedback";
import { edit } from "./useStudio";

/** Long edge of the picture area while editing. Exports are made separately at full size. */
const LIVE_EDGE = 860;
export const MAX_ZOOM = 4;

export function PrintStage({ photo, compare }: { photo: Photo; compare: boolean }) {
  const { settings: s } = photo;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<LiveFilm | null>(null);
  const cropped = useRef<HTMLCanvasElement | null>(null);
  const finished = useRef<HTMLCanvasElement | null>(null);
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [frame, setFrame] = useState(0);
  const [error, setError] = useState("");
  const [room, setRoom] = useState({ w: 0, h: 0 });
  const [split, setSplit] = useState(0.5);
  const [fontTick, setFontTick] = useState(0);

  const layout = useMemo(() => printLayout(s.format, s.frame), [s.format, s.frame]);
  const W = layout.w + SHADOW_PAD * 2, H = layout.h + SHADOW_PAD * 2;
  // Ignore most of the shadow margin when fitting, so the print itself is large.
  const mm = room.w ? Math.max(0.5, Math.min(room.w / (layout.w + SHADOW_PAD), room.h / (layout.h + SHADOW_PAD))) : 0;

  useEffect(() => {
    const el = box.current!;
    const o = new ResizeObserver(([e]) => setRoom({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    const live = new LiveFilm((d) => {
      const c = finished.current ?? (finished.current = makeCanvas(1, 1));
      if (c.width !== d.width || c.height !== d.height) { c.width = d.width; c.height = d.height; }
      ctx2d(c).putImageData(d, 0, 0);
      setFrame((n) => n + 1);
    });
    film.current = live;
    return () => { live.dispose(); film.current = null; };
  }, []);

  // 1. Load the picture. A replaced file keeps its id but gets a new revision.
  const { id, rev } = photo;
  const latest = useRef(photo);
  latest.current = photo;
  useEffect(() => {
    let live = true;
    setSource(null);
    setError("");
    finished.current = null;
    getPreview(latest.current).then((c) => live && setSource(c), (e) => live && setError(errorText(e)));
    return () => { live = false; };
  }, [id, rev]);

  // 2. Crop it whenever the picture, format or position changes.
  useEffect(() => {
    if (!source || !film.current) return;
    const k = LIVE_EDGE / Math.max(layout.pw, layout.ph);
    const c = cropped.current ?? (cropped.current = makeCanvas(1, 1));
    const w = Math.round(layout.pw * k), h = Math.round(layout.ph * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = ctx2d(c, true);
    drawCropped(x, source, source.width, source.height, s.crop, w, h);
    film.current.setImage(x.getImageData(0, 0, w, h));
  }, [source, s.crop, layout.pw, layout.ph]);

  // 3. Develop it whenever the film or sliders change.
  useEffect(() => {
    film.current?.setParams({ preset: s.preset, adjust: s.adjust });
  }, [s.preset, s.adjust, source]);

  useEffect(() => {
    loadFont(s.caption.font).then(() => setFontTick((n) => n + 1));
  }, [s.caption.font]);

  // 4. Put it in its frame.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !mm) return;
    const k = mm * Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(W * k);
    c.height = Math.round(H * k);
    const x = ctx2d(c);
    x.scale(k, k);
    x.translate(SHADOW_PAD, SHADOW_PAD);
    drawShadow(x, layout, s.frame.radius, s.frame.shadow, k);
    drawPrint(x, finished.current, s);
    if (compare && finished.current && cropped.current) {
      const { px, py, pw, ph } = layout, at = px + pw * split;
      x.save();
      x.beginPath();
      x.rect(px, py, pw * split, ph);
      x.clip();
      x.drawImage(cropped.current, px, py, pw, ph);
      x.restore();
      x.strokeStyle = "#fdfaf3";
      x.lineWidth = 0.5;
      x.beginPath();
      x.moveTo(at, py);
      x.lineTo(at, py + ph);
      x.stroke();
      const r = 15 / mm;
      x.fillStyle = "#fdfaf3";
      x.shadowColor = "rgba(40,26,14,.4)";
      x.shadowBlur = 6;
      x.beginPath();
      x.arc(at, py + ph / 2, r, 0, 7);
      x.fill();
      x.shadowColor = "transparent";
      x.strokeStyle = "#35261c";
      x.lineWidth = 1.7 / mm;
      x.lineCap = x.lineJoin = "round";
      x.beginPath();
      for (const d of [-1, 1]) {
        x.moveTo(at + d * r * 0.3, py + ph / 2 - r * 0.28);
        x.lineTo(at + d * r * 0.6, py + ph / 2);
        x.lineTo(at + d * r * 0.3, py + ph / 2 + r * 0.28);
      }
      x.stroke();
    }
  }, [frame, s, layout, mm, W, H, compare, split, fontTick]);

  // ---- moving the picture inside the frame ----
  const setCrop = useCallback((fn: (c: Crop) => Partial<Crop>) => edit((p) => ({ crop: { ...p.crop, ...fn(p.crop) } })), []);
  const pan = useCallback((dx: number, dy: number) => {
    if (!source || !mm) return;
    setCrop((c) => {
      const g = cropGeometry(source.width, source.height, c, layout.pw, layout.ph);
      const move = (v: number, d: number, slack: number) => (Math.abs(slack) < 0.05 ? v : clamp(v + d / mm / (slack / 2), -1, 1));
      return { x: move(c.x, dx, layout.pw - g.dw), y: move(c.y, dy, layout.ph - g.dh) };
    });
  }, [source, mm, layout.pw, layout.ph, setCrop]);
  const zoomBy = useCallback((f: number) => {
    if (!source) return;
    setCrop((c) => {
      const min = cropGeometry(source.width, source.height, c, layout.pw, layout.ph).minZoom;
      return { zoom: clamp(Math.max(c.zoom, min) * f, min, MAX_ZOOM) };
    });
  }, [source, layout.pw, layout.ph, setCrop]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moveSplit = (clientX: number) => {
    const r = canvas.current!.getBoundingClientRect();
    setSplit(clamp(((clientX - r.left) / mm - SHADOW_PAD - layout.px) / layout.pw, 0, 1));
  };
  const onMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    if (compare) { moveSplit(e.clientX); return; }
    if (pointers.current.size === 2) {
      const other = [...pointers.current].find(([pid]) => pid !== e.pointerId)![1];
      const dist = (p: { x: number; y: number }) => Math.hypot(p.x - other.x, p.y - other.y);
      zoomBy(dist(now) / Math.max(1, dist(prev)));
      pan((now.x - prev.x) / 2, (now.y - prev.y) / 2);
    } else pan(now.x - prev.x, now.y - prev.y);
    pointers.current.set(e.pointerId, now);
  };
  const drop = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);

  // React's wheel listener is passive, so attach one that can stop page scroll.
  useEffect(() => {
    const c = canvas.current!;
    const wheel = (e: WheelEvent) => { e.preventDefault(); if (!compare) zoomBy(Math.exp(-e.deltaY * 0.0016)); };
    c.addEventListener("wheel", wheel, { passive: false });
    return () => c.removeEventListener("wheel", wheel);
  }, [zoomBy, compare]);

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 24 : 6;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (compare && (e.key === "ArrowLeft" || e.key === "ArrowRight")) setSplit((v) => clamp(v + (e.key === "ArrowLeft" ? -0.04 : 0.04), 0, 1));
    else if (d[e.key]) pan(...d[e.key]);
    else if (e.key === "+" || e.key === "=") zoomBy(1.06);
    else if (e.key === "-") zoomBy(1 / 1.06);
    else return;
    e.preventDefault();
  };

  const waiting = !finished.current && !error;
  const pic = { left: (SHADOW_PAD + layout.px) * mm, top: (SHADOW_PAD + layout.py) * mm, width: layout.pw * mm, height: layout.ph * mm };
  return (
    <div ref={box} className="relative min-h-0 min-w-0 grow">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: W * mm, height: H * mm }}>
        <canvas
          ref={canvas}
          tabIndex={0}
          role="img"
          data-testid="stage"
          aria-label={compare ? "Before and after. Drag or use the arrow keys to move the divider." : `Preview of ${photo.name}. Drag or use the arrow keys to move the photo, plus and minus to zoom.`}
          className={`size-full touch-none ${compare ? "cursor-ew-resize" : "cursor-grab active:cursor-grabbing"}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (compare) moveSplit(e.clientX);
          }}
          onPointerMove={onMove}
          onPointerUp={drop}
          onPointerCancel={drop}
          onKeyDown={onKey}
        />
        <div key={`${id}.${rev}.${waiting}`} aria-hidden className={`pointer-events-none absolute ${waiting ? "waiting" : error ? "hidden" : "developing"}`} style={pic} />
        {waiting && <p role="status" className="absolute text-center text-ink" style={{ ...pic, height: undefined, top: pic.top + pic.height / 2 - 14 }}>Developing</p>}
        {error && <p role="alert" className="absolute grid place-items-center bg-leaf p-4 text-center" style={pic}>{error}</p>}
      </div>
    </div>
  );
}
