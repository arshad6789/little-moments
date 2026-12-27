import type { Metadata } from "next";
import Link from "next/link";
import { TEMPLATES } from "@/lib/scrapbook/templates";
import { PAGE_SIZES } from "@/lib/scrapbook/types";
import { buttonClass } from "@/components/ui/Button";
import { Footer } from "@/components/site/Footer";
import { TemplatePreview } from "@/components/site/TemplatePreview";
import { cx } from "@/lib/utils";

export const metadata: Metadata = { title: "Templates", description: "Seven editable scrapbook layouts for trips, friends, birthdays, summers and ordinary weeks." };

export default function Page() {
  return (
    <>
      <main id="main" className="mx-auto max-w-[76rem] px-5 pb-20 pt-10 lg:px-8 lg:pt-16">
        <h1 className="font-display text-5xl leading-none sm:text-6xl">Templates</h1>
        <p className="mt-4 max-w-xl text-bark">Every piece can be moved, resized, recoloured or thrown away. Open one, tap a frame and add your own photo.</p>
        <ul className="mt-10 columns-1 gap-10 sm:columns-2 lg:columns-3">
          {TEMPLATES.map((t) => (
            <li key={t.id} className="mb-12 break-inside-avoid px-1 pt-1">
              <Link href={`/scrapbook?template=${t.id}`} aria-label={`Open ${t.name}`} tabIndex={-1}><TemplatePreview template={t} /></Link>
              <h2 className="mt-4 font-text text-xl leading-tight">{t.name}</h2>
              <p className="text-[0.95rem] text-bark">{t.note}. {PAGE_SIZES[t.size].name}, {t.samples.length} photos.</p>
              <Link href={`/scrapbook?template=${t.id}`} className={cx(buttonClass("outline", true), "mt-3")}>Use this template</Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
