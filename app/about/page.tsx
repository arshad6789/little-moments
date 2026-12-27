import type { Metadata } from "next";
import Link from "next/link";
import { samplePhoto } from "@/lib/print/defaults";
import { buttonClass } from "@/components/ui/Button";
import { Footer } from "@/components/site/Footer";
import { SamplePrint } from "@/components/site/SamplePrint";

export const metadata: Metadata = { title: "About", description: "What Little Moments does with your photos, and what it never does." };
const print = samplePhoto("river", { format: "polaroid", preset: "nostalgic", caption: { text: "worth keeping", font: "homemade" } });

export default function Page() {
  return (
    <>
      <main id="main" className="mx-auto grid max-w-[70rem] gap-10 px-5 pb-20 pt-10 lg:grid-cols-[1fr_24rem] lg:gap-20 lg:px-8 lg:pt-16">
        <article className="max-w-[38rem] font-text leading-[1.75] [&_h2]:mb-2 [&_h2]:mt-9 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-tight">
          <h1 className="font-display text-5xl leading-none sm:text-6xl">About</h1>
          <p className="mt-6">Phones take wonderful photos that almost nobody looks at twice. Instant prints get stuck to fridges, tucked into books and passed around a table. Little Moments gives an ordinary photo that second life.</p>
          <h2>Your photos stay with you</h2>
          <p>Cropping, developing and exporting all happen inside your browser. There is no account, no database and no upload. Work in progress is saved in this browser only, so clearing your browsing data removes it. Download what you want to keep.</p>
          <h2>How the film works</h2>
          <p>Each film is a small simulation rather than a tint. It rolls off bright highlights, lets colour layers bleed into one another, spreads a little light around windows and skies, softens fine detail, and lays down grain that is strongest in the midtones. Nothing in your photo is invented or replaced.</p>
          <h2>Printing</h2>
          <p>Downloads carry their real measurements. Open an Instax Mini print in most print software and it comes out at 54 × 86 mm. Matte or lustre photo paper looks closest to the real thing.</p>
          <p className="mt-4">Books download as a PDF at A4 or A5. One version is for a print shop, with extra image around the edge for trimming. Another is arranged so you can print both sides at home, fold the stack and staple it.</p>
          <h2>Credits</h2>
          <p>Sample photographs are from the Kodak Lossless True Color Image Suite, which Kodak released for unrestricted use. The coffee cup by Rachel Michetti and the cat by Stefan van der Walt are in the public domain. Typefaces are open source.</p>
          <Link href="/studio" className={`${buttonClass()} mt-10 font-sans`}>Open the studio</Link>
        </article>
        <SamplePrint photo={print} edge={900} label="Instant print of a mountain river" className="mx-auto w-full max-w-sm rotate-[3deg] self-start lg:sticky lg:top-24" />
      </main>
      <Footer />
    </>
  );
}
