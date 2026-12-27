import Link from "next/link";
import { FORMATS, formatById } from "@/lib/print/formats";
import { samplePhoto } from "@/lib/print/defaults";
import { SHADOW_PAD } from "@/lib/print/render";
import { templateById } from "@/lib/scrapbook/templates";
import type { FormatId } from "@/lib/types";
import { buttonClass } from "@/components/ui/Button";
import { BookShowcase } from "@/components/site/BookShowcase";
import { Deco } from "@/components/site/Deco";
import { FilmShowcase } from "@/components/site/FilmShowcase";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/site/Hero";
import { SamplePrint } from "@/components/site/SamplePrint";
import { TemplatePreview } from "@/components/site/TemplatePreview";

const formatPhotos = {
  mini: samplePhoto("lighthouse", { format: "mini", preset: "flash" }),
  square: samplePhoto("river", { format: "square", preset: "original", crop: { x: 0.1 } }),
  wide: samplePhoto("street", { format: "wide", preset: "retro" }),
  polaroid: samplePhoto("pier", { format: "polaroid", preset: "warm", crop: { x: 0.2 }, frame: { color: "cream" } }),
} satisfies Record<FormatId, ReturnType<typeof samplePhoto>>;
/** Every print on the shelf shares one scale, so their sizes compare honestly. */
const shelf = FORMATS.reduce((n, f) => n + f.card[0] + SHADOW_PAD * 2, 0);

const layouts = ["couple", "summer", "minimal"].map((id) => templateById(id)!);
const step2 = samplePhoto("island", { format: "wide", preset: "pastel", caption: { text: "nowhere to be", font: "reenie" } });

export default function Home() {
  return (
    <>
      <main id="main" className="overflow-x-clip">
        <Hero />

        <section className="mx-auto max-w-[76rem] px-5 py-16 lg:px-8 lg:py-24">
          <h2 className="max-w-xl font-display text-4xl leading-tight sm:text-5xl">Cut to the size of real film</h2>
          <p className="mt-3 max-w-lg text-bark">Shown to scale. Each one keeps the exact proportions of the original, so a print fits a real album sleeve.</p>
          <div className="mt-10 grid grid-cols-2 items-end gap-x-2 gap-y-8 sm:flex sm:justify-between sm:gap-0">
            {FORMATS.map((f) => (
              <Link key={f.id} href={`/studio?format=${f.id}`} className="group flex min-w-0 flex-col items-center text-center" style={{ flexBasis: `${((f.card[0] + SHADOW_PAD * 2) / shelf) * 100}%` }}>
                <SamplePrint photo={formatPhotos[f.id]} edge={700} label={`${f.name} print`} className={f.id === "mini" ? "w-[64%] sm:w-full" : f.id === "square" ? "w-[80%] sm:w-full" : f.id === "polaroid" ? "w-[94%] sm:w-full" : "w-full"} />
                <span className="mt-1 font-text text-lg leading-tight underline-offset-4 group-hover:underline">{f.name}</span>
                <span className="text-[0.95rem] leading-snug text-bark">{formatById(f.id).card.join(" × ")} mm</span>
              </Link>
            ))}
          </div>
        </section>

        <FilmShowcase />

        <section className="mx-auto max-w-[76rem] px-5 py-16 lg:px-8 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-lg font-display text-4xl leading-tight sm:text-5xl">Then give them a page to live on</h2>
            <Link href="/templates" className={buttonClass("outline")}>See all templates</Link>
          </div>
          <div className="mt-10 grid gap-8 sm:grid-cols-[3fr_5.3fr_3fr] sm:items-center">
            {layouts.map((t) => (
              <Link key={t.id} href={`/scrapbook?template=${t.id}`} className="group block">
                <TemplatePreview template={t} />
                <span className="mt-4 block font-text text-lg leading-tight underline-offset-4 group-hover:underline">{t.name}</span>
                <span className="text-[0.95rem] text-bark">{t.note}</span>
              </Link>
            ))}
          </div>
        </section>

        <BookShowcase />

        <section className="bg-leaf/60">
          <div className="mx-auto max-w-[76rem] px-5 py-16 lg:px-8 lg:py-24">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">How it works</h2>
            <ol className="mt-10 grid gap-10 sm:grid-cols-3">
              <li>
                <div className="grid h-60 place-items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/samples/island.jpg" alt="An ordinary phone photo of an island" width={752} height={496} loading="lazy" className="w-56 rounded-md" />
                </div>
                <h3 className="mt-4 font-text text-xl">1. Choose a photo</h3>
                <p className="mt-1 text-bark">Any JPG, PNG or WebP. It opens in your browser and is never uploaded.</p>
              </li>
              <li>
                <div className="grid h-60 place-items-center"><SamplePrint photo={step2} edge={700} label="The same photo as a wide instant print" className="w-72 rotate-[-2deg]" /></div>
                <h3 className="mt-4 font-text text-xl">2. Make it a print</h3>
                <p className="mt-1 text-bark">Set the format, film, frame and caption. The preview changes as you go.</p>
              </li>
              <li>
                <div className="relative grid h-60 place-items-center">
                  <TemplatePreview template={templateById("travel")!} className="h-56" />
                </div>
                <h3 className="mt-4 font-text text-xl">3. Download, or keep going</h3>
                <p className="mt-1 text-bark">Save the print at full size, paste it into a scrapbook page, or fill a whole book.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="relative mx-auto max-w-[76rem] px-5 py-20 text-center lg:py-28">
          <Deco kind="lavender" className="absolute left-[6%] top-10 hidden w-32 rotate-[-14deg] md:block" />
          <Deco kind="cosmos" className="absolute bottom-16 right-[9%] hidden w-32 rotate-[12deg] md:block" />
          <h2 className="mx-auto max-w-2xl font-display text-5xl leading-[1.02] sm:text-6xl">There’s a photo on your phone that deserves this</h2>
          <Link href="/studio" className={`${buttonClass()} mt-8`}>Create your first Instax</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
