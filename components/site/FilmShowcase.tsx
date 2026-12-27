"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { PresetId } from "@/lib/types";
import { PRESETS } from "@/lib/film/presets";
import { samplePhoto, type SampleId } from "@/lib/print/defaults";
import { buttonClass } from "@/components/ui/Button";
import { cx } from "@/lib/utils";
import { SamplePrint } from "./SamplePrint";

const PICKS: { id: SampleId; name: string }[] = [{ id: "headland", name: "lighthouse on a headland" }, { id: "barn", name: "red barn by a pond" }, { id: "parrots", name: "two parrots" }];

export function FilmShowcase() {
  const [film, setFilm] = useState<PresetId>("warm");
  const [pick, setPick] = useState(PICKS[0]);
  const photo = useMemo(() => samplePhoto(pick.id, { format: "polaroid", preset: film, crop: { x: pick.id === "headland" ? -0.1 : 0 } }), [pick, film]);
  const preset = PRESETS.find((p) => p.id === film)!;
  return (
    <section id="films" className="linen border-y border-kraft/50">
      <div className="mx-auto grid max-w-[76rem] gap-8 px-5 py-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:px-8 lg:py-24">
        <div className="relative mx-auto w-full max-w-[34rem]">
          <SamplePrint photo={photo} edge={1100} develop={false} label={`A ${pick.name} on ${preset.name} film`} className="relative mx-auto w-[86%]" />
          <figure className="absolute -bottom-2 left-0 w-[34%] rotate-[-4deg]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/samples/${pick.id}.jpg`} alt="The same photo before" width={752} height={496} loading="lazy" className="w-full rounded-[1px] shadow-card" />
            <figcaption className="mt-1 text-center font-hand text-xl leading-none">before</figcaption>
          </figure>
        </div>
        <div>
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">Six films, each with its own temperament</h2>
          <p className="mt-3 max-w-md text-bark">Colour bleeds, highlights glow and grain settles the way it does in a real print. Pick one and watch it change.</p>
          <div role="radiogroup" aria-label="Film" className="mt-6 grid gap-x-3 sm:grid-cols-2">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={p.id === film} onClick={() => setFilm(p.id)}
                className={cx("border-b border-bark/25 px-3 py-3 text-left transition-colors", p.id === film ? "bg-leaf" : "hover:bg-leaf/50")}>
                <span className="block font-text text-lg leading-tight">{p.name}</span>
                <span className="text-[0.95rem] text-bark">{p.note}</span>
              </button>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link href={`/studio?film=${film}`} className={buttonClass()}>Use {preset.name}</Link>
            <div role="group" aria-label="Try another photo" className="flex gap-2">
              {PICKS.map((p) => (
                <button key={p.id} type="button" aria-label={`Show the ${p.name}`} aria-pressed={p === pick} onClick={() => setPick(p)} className={cx("h-12 w-14 rounded-[3px] bg-cover bg-center ring-offset-2 ring-offset-[#dfd1b8]", p === pick && "ring-2 ring-ink")} style={{ backgroundImage: `url(/samples/${p.id}.jpg)` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
