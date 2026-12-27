"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toJpeg } from "@/lib/book/export";
import { PAGE_STYLES, pageFromStyle, styleById } from "@/lib/book/styles";
import { withSamples } from "@/lib/book/samples";
import { renderPage } from "@/lib/scrapbook/render";
import { FlipBook } from "@/components/book/FlipBook";
import { inLine } from "@/components/book/PageThumb";
import { buttonClass } from "@/components/ui/Button";
import { useInView } from "@/components/ui/useInView";

const DEMO = ["cover-bestie", "torn-trio", "four-and-note", "camera-roll", "now-playing", "messages", "hearts", "back-cover"];
let made: Promise<string[]> | null = null;
const demoPages = () =>
  (made ??= (async () => {
    const urls: string[] = [];
    for (const [i, id] of DEMO.entries()) {
      const { doc, find } = withSamples(pageFromStyle(styleById(id)), i + 2);
      const c = await inLine(() => renderPage(doc, find, { scale: 0.7, quality: "preview" }));
      urls.push(URL.createObjectURL(await toJpeg(c, 0.86)));
    }
    return urls;
  })());

/** A working flip book, made on the spot by the same code as a real download. */
export function BookShowcase() {
  const [ref, seen] = useInView<HTMLElement>("500px");
  const [pages, setPages] = useState<string[] | null>(null);
  useEffect(() => {
    if (!seen) return;
    let live = true;
    demoPages().then((p) => live && setPages(p), () => { made = null; });
    return () => { live = false; };
  }, [seen]);
  return (
    <section ref={ref} className="linen border-y border-kraft/50">
      <div className="mx-auto max-w-[84rem] px-5 py-16 lg:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="max-w-xl">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">Or make them a whole magazine</h2>
            <p className="mt-3 text-bark">Fill a book from {PAGE_STYLES.length} page styles, print it as a PDF, or send it as a file with pages that really turn. Try this one.</p>
          </div>
          <Link href="/book" className={buttonClass()}>Make a book</Link>
        </div>
        {pages ? <FlipBook pages={pages} title="Sample book" keys="focus" className="-mx-5 mt-6 h-[36rem] sm:mx-0 lg:h-[44rem]" /> : <div role="status" className="mt-6 grid h-[36rem] place-items-center text-bark lg:h-[44rem]">Printing the pages</div>}
      </div>
    </section>
  );
}
