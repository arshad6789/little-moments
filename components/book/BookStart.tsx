"use client";
import Link from "next/link";
import { Undo2 } from "lucide-react";
import { albumFromStarter, STARTERS, starterPhotos } from "@/lib/book/starters";
import { PAGE_STYLES, styleById } from "@/lib/book/styles";
import { setAlbum, undo, useBook } from "@/lib/store/scrapbook";
import { Button } from "@/components/ui/Button";
import { StylePreview } from "./StylePreview";

const at = (id: string) => PAGE_STYLES.findIndex((s) => s.id === id);

export function BookStart() {
  const canUndo = useBook((s) => s.past.length > 0);
  return (
    <main id="main" className="linen min-h-[calc(100dvh-3.5rem-1px)] px-5 pb-16 pt-10 lg:px-8 lg:pt-14">
      <div className="mx-auto max-w-[76rem]">
        <h1 className="font-display text-5xl leading-none sm:text-6xl">Make a book</h1>
        <p className="mt-4 max-w-xl text-bark">Pick one to start. Every page can be changed, moved or swapped for any of the {PAGE_STYLES.length} page styles, then printed like a magazine or sent as a flip book.</p>
        <p className="mt-2 text-bark">Been sent one? <Link href="/read" className="text-ink underline underline-offset-4">Open a flip book</Link></p>
        {canUndo && <Button variant="outline" icon={Undo2} className="mt-5" onClick={undo}>Bring back the last book</Button>}
        <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-10">
          {STARTERS.map((s) => {
            const shown = s.pages.filter((p) => p !== "blank");
            return (
              <li key={s.id}>
                <button type="button" onClick={() => setAlbum(albumFromStarter(s))} className="group w-full text-left">
                  <span className="relative block pr-[9%] pt-[3%]">
                    {shown[1] && <span aria-hidden className="absolute inset-y-[3%] right-0 block w-[88%] origin-bottom-left rotate-[3deg] transition-[rotate] duration-200 group-hover:rotate-[6deg]"><StylePreview style={styleById(shown[1])} index={at(shown[1])} className="shadow-card" /></span>}
                    <StylePreview style={styleById(shown[0])} index={at(shown[0])} className="relative shadow-[0_2px_3px_rgb(62_42_24/0.25),0_14px_28px_-10px_rgb(62_42_24/0.45)]" />
                  </span>
                  <span className="mt-4 block font-text text-lg leading-tight underline-offset-4 group-hover:underline">{s.name}</span>
                  <span className="mt-0.5 block text-[0.95rem] leading-snug text-bark">{s.note}. {s.pages.length} pages, up to {starterPhotos(s)} photos.</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
