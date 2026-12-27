"use client";
import { useEffect, useRef, useState } from "react";
import { loadViewer } from "@/lib/book/viewer";

export function FlipBook({ pages, title, board, className, keys }: { pages: string[]; title: string; board?: string; className?: string; keys?: "focus" | "window" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    let book: { destroy(): void } | undefined;
    loadViewer().then((v) => { if (live && ref.current) book = v.mount(ref.current, { pages, title, board, keys }); }, () => live && setFailed(true));
    return () => { live = false; book?.destroy(); };
  }, [pages, title, board, keys]);
  return <div className={className}><div ref={ref} className="size-full" />{failed && <p role="alert" className="p-6 text-center">The flip book couldn’t be loaded. Check your connection and open it again.</p>}</div>;
}
