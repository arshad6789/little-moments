"use client";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    LittleFlipbook?: { mount: (el: HTMLElement, o: { pages: string[]; title?: string; keys?: "focus" | "window" }) => { destroy: () => void } };
  }
}

let loading: Promise<void> | null = null;
/** The viewer is a plain script, because downloads carry the very same file inside them. */
function loadViewer() {
  if (window.LittleFlipbook) return Promise.resolve();
  return (loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/flipbook.js";
    s.onload = () => resolve();
    s.onerror = () => { loading = null; reject(new Error("The flip book couldn't be loaded.")); };
    document.head.appendChild(s);
  }));
}

export function FlipBook({ pages, title, className, keys }: { pages: string[]; title: string; className?: string; keys?: "focus" | "window" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    let book: { destroy: () => void } | undefined;
    loadViewer().then(() => { if (live && ref.current) book = window.LittleFlipbook!.mount(ref.current, { pages, title, keys }); }, () => live && setFailed(true));
    return () => { live = false; book?.destroy(); };
  }, [pages, title, keys]);
  return <div className={className}><div ref={ref} className="size-full" />{failed && <p role="alert" className="p-6 text-center">The flip book couldn’t be loaded. Check your connection and open it again.</p>}</div>;
}
