"use client";
import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { MAX_PAGES } from "@/lib/scrapbook/types";
import { goToPage, useBook } from "@/lib/store/scrapbook";
import { cx } from "@/lib/utils";
import { PageThumb } from "./PageThumb";

/** The whole book laid out as facing pages, the way a printer would see it. */
export function PageStrip({ onAdd }: { onAdd: () => void }) {
  const album = useBook((s) => s.album)!;
  const page = useBook((s) => s.page);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [page, album.pages.length]);
  return (
    <div ref={box} role="group" aria-label="Pages" className="thin-scroll flex shrink-0 items-center overflow-x-auto overscroll-x-contain border-t border-kraft/40 bg-paper/75 px-2 py-1.5 lg:px-4 lg:py-3">
      {album.pages.map((d, i) => (
        <button key={d.els[0]?.id ?? `blank-${i}`} type="button" aria-label={`Page ${i + 1}, ${d.name}`} aria-current={i === page} title={`Page ${i + 1}, ${d.name}`} onClick={() => goToPage(i)}
          className={cx("relative h-[4.25rem] w-12 shrink-0 bg-leaf shadow-card ring-offset-1 ring-offset-paper lg:h-[6.5rem] lg:w-[4.6rem]", i === page && "z-10 ring-2 ring-ink", i % 2 === 0 ? "mr-2.5 lg:mr-4" : "")}>
          <PageThumb doc={d} active={i === page} />
          <span className="absolute bottom-0.5 right-0.5 rounded-sm bg-leaf/85 px-1 text-[0.75rem] leading-[1.15rem] tabular-nums">{i + 1}</span>
        </button>
      ))}
      <button type="button" aria-label="Add a page" title="Add a page" disabled={album.pages.length >= MAX_PAGES} onClick={onAdd} className="grid h-[4.25rem] w-12 shrink-0 place-items-center border border-dashed border-bark/60 text-bark hover:bg-leaf/70 disabled:opacity-40 lg:h-[6.5rem] lg:w-[4.6rem]"><Plus aria-hidden /></button>
    </div>
  );
}
