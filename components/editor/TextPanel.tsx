"use client";
import type { TextEffect } from "@/lib/scrapbook/types";
import type { FontId } from "@/lib/types";
import { fontById } from "@/lib/print/fonts";
import { Group } from "@/components/ui/Controls";
import { addText } from "@/components/scrapbook/actions";

const STARTS: { label: string; text: string; font: FontId; size: number; show: number; effect?: TextEffect; color?: string }[] = [
  { label: "Handwritten title", text: "our little days", font: "belle", size: 120, show: 34 },
  { label: "Magazine masthead", text: "MAIN EVENT", font: "abril", size: 170, show: 30 },
  { label: "Bold headline", text: "BEST DAY EVER", font: "anton", size: 130, show: 28 },
  { label: "Marker heading", text: "just us two", font: "reenie", size: 110, show: 36 },
  { label: "Handwritten note", text: "write something here", font: "caveat", size: 64, show: 28 },
  { label: "Typeset line", text: "A quiet Sunday", font: "caslon", size: 64, show: 22 },
  { label: "Neon sign", text: "all night", font: "pacifico", size: 130, show: 26, effect: "neon", color: "#ff4f7b" },
  { label: "Cut-out letters", text: "you and me", font: "abril", size: 110, show: 26, effect: "ransom" },
  { label: "Painted note", text: "A few words about today, straight on top of a photo.", font: "poppins", size: 44, show: 17, effect: "brush", color: "#2f2a2b" },
  { label: "Paper strips", text: "clipped from somewhere", font: "typewriter", size: 52, show: 20, effect: "strip", color: "#2f2a2b" },
];

export function TextPanel() {
  return (
    <Group title="Add text">
      <div className="grid gap-2">
        {STARTS.map((t) => (
          <button key={t.label} type="button" aria-label={`Add ${t.label.toLowerCase()}`} onClick={() => addText(t.text, { font: t.font, size: t.size, effect: t.effect, ...(t.color ? { color: t.color } : {}) })}
            className={`min-h-16 overflow-hidden rounded-lg px-3 py-2 leading-tight ${t.effect === "neon" ? "bg-[#2c2422] hover:bg-ink" : "bg-paper hover:bg-sand"}`}
            style={{ fontFamily: `"${fontById(t.font).family}", cursive`, fontSize: t.show, ...(t.effect === "neon" ? { color: "#ffd9e3", textShadow: "0 0 6px #ff4f7b, 0 0 14px #ff4f7b" } : {}) }}>
            {t.effect === "ransom"
              ? [...t.text].map((ch, i) => (ch === " " ? " " : <span key={i} className="mx-px inline-block px-1" style={{ background: ["#efc4bc", "#f2dd9c", "#2f2a2b", "#c4d6df"][i % 4], color: i % 4 === 2 ? "#fbf7ee" : undefined, rotate: `${(i % 3) * 4 - 4}deg` }}>{ch}</span>))
              : t.effect === "strip" || t.effect === "brush" ? <span className="box-decoration-clone bg-[#fffdf8] px-1.5 shadow-sm">{t.text}</span> : t.text}
          </button>
        ))}
      </div>
    </Group>
  );
}
