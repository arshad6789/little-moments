"use client";
import { useEffect, useRef, useState } from "react";

/** True once the element has come near the screen; artwork below the fold waits for it. */
export function useInView<T extends HTMLElement>(margin = "250px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || seen) return;
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: margin });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}
