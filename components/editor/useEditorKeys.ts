"use client";
import { useEffect } from "react";
import { duplicateEl, patchEl, redo, removeEl, reorder, select, undo, useBook } from "@/lib/store/scrapbook";

/** Undo, delete, nudge and layer shortcuts. `onPage` turns pages when nothing is selected. */
export function useEditorKeys(onPage?: (by: -1 | 1) => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input:not([type=range]), textarea, select, dialog, [data-no-keys]")) return;
      const mod = e.metaKey || e.ctrlKey;
      const { selected: id, doc } = useBook.getState();
      const el = doc?.els.find((x) => x.id === id);
      const arrows = e.key.startsWith("Arrow") && !t.closest("input, [role=tab], [role=radio]");
      if (mod && e.key.toLowerCase() === "z") (e.shiftKey ? redo : undo)();
      else if (mod && e.key.toLowerCase() === "y") redo();
      else if (!el || !id) {
        if (!onPage || !arrows || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        onPage(e.key === "ArrowLeft" ? -1 : 1);
      } else if (mod && e.key.toLowerCase() === "d") duplicateEl(id);
      else if (e.key === "Delete" || e.key === "Backspace") removeEl(id);
      else if (e.key === "Escape") select(null);
      else if (e.key === "]") reorder(id, "forward");
      else if (e.key === "[") reorder(id, "backward");
      else if (arrows && !(el.type === "picture" && el.lock)) {
        const n = e.shiftKey ? 20 : 4;
        patchEl(id, { x: el.x + (e.key === "ArrowLeft" ? -n : e.key === "ArrowRight" ? n : 0), y: el.y + (e.key === "ArrowUp" ? -n : e.key === "ArrowDown" ? n : 0) }, `nudge-${id}`);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onPage]);
}
