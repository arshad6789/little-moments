"use client";
import Link from "next/link";
import type { BackgroundId, PageSize } from "@/lib/scrapbook/types";
import { PAGE_SIZES, type Doc } from "@/lib/scrapbook/types";
import { BACKGROUNDS, BOOK_BACKGROUNDS, TINTS } from "@/lib/scrapbook/backgrounds";
import { patchDoc, resizePage } from "@/lib/store/scrapbook";
import { buttonClass } from "@/components/ui/Button";
import { Group, Swatches } from "@/components/ui/Controls";
import { cx } from "@/lib/utils";

const pattern: Partial<Record<BackgroundId, React.CSSProperties>> = {
  grid: { backgroundImage: "linear-gradient(rgb(122 140 150 / .4) 1px, transparent 1px), linear-gradient(90deg, rgb(122 140 150 / .4) 1px, transparent 1px)", backgroundSize: "9px 9px" },
  dotted: { backgroundImage: "radial-gradient(rgb(125 102 85 / .7) 1px, transparent 1.3px)", backgroundSize: "8px 8px" },
  vintage: { boxShadow: "inset 0 0 14px rgb(116 74 30 / .5)" },
};

export function SizePicker({ value, onChange }: { value?: PageSize; onChange: (s: PageSize) => void }) {
  return (
    <div role="group" aria-label="Page size" className="grid grid-cols-3 gap-2">
      {(["portrait", "landscape", "square"] as PageSize[]).map((id) => {
        const p = PAGE_SIZES[id];
        return (
          <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)} className={cx("flex flex-col items-center gap-2 rounded-lg px-1 pb-2.5 pt-4 leading-tight transition-colors", id === value ? "bg-sand font-semibold" : "hover:bg-sand/50")}>
            <span className="grid h-16 place-items-center"><span className="border border-bark/60 bg-[#fdfcf8] shadow-card" style={{ width: p.w / 27, height: p.h / 27 }} /></span>
            {p.name}
          </button>
        );
      })}
    </div>
  );
}

const swatch = (id: BackgroundId): React.CSSProperties => {
  const white = "rgb(255 255 255 / .55)";
  switch (id) {
    case "gingham": return { backgroundImage: `linear-gradient(90deg, ${white} 50%, transparent 50%), linear-gradient(${white} 50%, transparent 50%)`, backgroundSize: "12px 12px" };
    case "checker": return { backgroundImage: `conic-gradient(${white} 25%, transparent 0 50%, ${white} 0 75%, transparent 0)`, backgroundSize: "20px 20px" };
    case "stripes": return { backgroundImage: `linear-gradient(90deg, ${white} 50%, transparent 50%)`, backgroundSize: "14px 14px" };
    case "hearts": return { backgroundImage: "radial-gradient(rgb(255 255 255 / .8) 2.5px, transparent 3px)", backgroundSize: "13px 13px" };
    case "glitter": return { backgroundImage: "radial-gradient(white 0.7px, transparent 1px), radial-gradient(rgb(180 130 140 / .5) 0.6px, transparent 1px)", backgroundSize: "5px 6px, 7px 5px" };
    case "denim": return { backgroundImage: "repeating-linear-gradient(60deg, rgb(255 255 255 / .18) 0 1px, transparent 1px 3px)" };
    case "watercolour": return { backgroundImage: "radial-gradient(60% 80% at 20% 30%, rgb(255 255 255 / .6), transparent), radial-gradient(60% 70% at 85% 80%, rgb(80 110 160 / .3), transparent)" };
    case "newsprint": return { backgroundImage: "repeating-linear-gradient(rgb(70 60 50 / .28) 0 1.5px, transparent 1.5px 5px)" };
    case "night": return { backgroundImage: "radial-gradient(#fff6de 0.8px, transparent 1.2px)", backgroundSize: "15px 13px" };
    default: return pattern[id] ?? {};
  }
};

export function PaperPicker({ doc, bold }: { doc: Doc; bold?: boolean }) {
  const list = bold ? [...BOOK_BACKGROUNDS, ...BACKGROUNDS] : BACKGROUNDS;
  return (
    <>
      <Group title="Paper">
        <div role="radiogroup" aria-label="Paper" className="grid grid-cols-3 gap-2">
          {list.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={b.id === doc.background} onClick={() => patchDoc({ background: b.id, tint: undefined })} className="rounded-lg text-left text-[0.95rem] leading-tight">
              <span className={cx("fibre mb-1.5 block h-14 rounded-md border border-bark/25 ring-offset-2 ring-offset-leaf", b.id === doc.background && "ring-2 ring-ink")} style={{ backgroundColor: b.id === doc.background && doc.tint ? doc.tint : b.base, ...swatch(b.id) }} />
              {b.name}
            </button>
          ))}
        </div>
      </Group>
      {bold && (
        <Group title="Paper colour">
          <Swatches label="Paper colour" value={doc.tint ?? ""} options={TINTS.map((value, i) => ({ value, name: `Colour ${i + 1}` }))} onChange={(tint) => patchDoc({ tint })} />
        </Group>
      )}
    </>
  );
}

export function PagePanel({ doc }: { doc: Doc }) {
  return (
    <>
      <Group title="Page size"><SizePicker value={doc.size} onChange={resizePage} /></Group>
      <PaperPicker doc={doc} />
      <Group title="Templates">
        <p className="-mt-2 mb-3 text-[0.95rem] text-bark">Start over from a ready-made layout with your own photos.</p>
        <Link href="/templates" className={cx(buttonClass("outline"), "w-full")}>Browse templates</Link>
      </Group>
    </>
  );
}
