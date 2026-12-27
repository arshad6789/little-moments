import Link from "next/link";
import { samplePhoto } from "@/lib/print/defaults";
import { buttonClass } from "@/components/ui/Button";
import { Deco } from "./Deco";
import { SamplePrint } from "./SamplePrint";

const lighthouse = samplePhoto("lighthouse", { format: "mini", preset: "original", crop: { y: 0.1 }, caption: { text: "low tide", font: "caveat", align: "left", size: 120 } });
const pane = samplePhoto("window", { format: "square", preset: "warm", crop: { x: 0.1 }, frame: { color: "cream" }, caption: { text: "Kochi, December ’26 ♡", font: "nothing", color: "#6b4a33" } });
const boat = samplePhoto("boat", { format: "wide", preset: "nostalgic", caption: { text: "last boat home", font: "belle", size: 120 } });
const sails = samplePhoto("sails", { format: "mini", preset: "pastel", crop: { y: 0.4, zoom: 1.1 }, caption: { dateOn: true, dateStyle: "stamp", date: "2026-07-04" } });

export function Hero() {
  return (
    <section className="mx-auto grid max-w-[84rem] items-center gap-x-6 px-5 pb-12 pt-10 sm:pt-14 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:px-10 lg:py-8">
      <div className="relative z-10">
        <h1 className="font-display text-[clamp(3.1rem,1.6rem+6.2vw,6.6rem)] leading-[0.95] tracking-[-0.02em]">Make it feel like a memory.</h1>
        <p className="mt-6 max-w-[27rem] font-text text-lg leading-relaxed text-bark sm:text-xl">Turn your favourite moments into beautiful instant photographs.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/studio" className={buttonClass()}>Create your first Instax</Link>
          <a href="#films" className={buttonClass("outline")}>Explore styles</a>
        </div>
      </div>
      <div className="relative mx-auto mt-6 aspect-[10/10.4] w-full max-w-[44rem] lg:mt-0">
        <SamplePrint photo={boat} edge={900} wait={500} label="Wide instant print of a fishing boat at dusk" className="absolute left-[27%] top-[-1%] w-[68%] rotate-[4deg]" />
        <SamplePrint photo={lighthouse} edge={900} label="Mini instant print of a white lighthouse" className="absolute left-[-3%] top-[13%] w-[45%] rotate-[-7deg]" />
        <SamplePrint photo={sails} edge={800} wait={1300} label="Mini instant print of sailing boats" className="absolute left-[63%] top-[43%] w-[37%] rotate-[9deg]" />
        <SamplePrint photo={pane} edge={900} wait={900} label="Square instant print of an arched green window and hibiscus" className="absolute left-[25%] top-[45%] w-[50%] rotate-[-2.5deg]" />
        <Deco kind="tape-gingham" color={3} className="absolute left-[4%] top-[14%] w-[24%] rotate-[-16deg]" />
        <Deco kind="tape-stripe" color={2} className="absolute left-[53%] top-[2%] w-[24%] rotate-[7deg]" />
        <Deco kind="sprig" className="absolute left-[7%] top-[69%] w-[17%] rotate-[-28deg]" />
        <Deco kind="daisy" className="absolute left-[16%] top-[83%] w-[15%] rotate-[10deg]" />
        <Deco kind="clip" color={1} className="absolute left-[84%] top-[42%] w-[6%] rotate-[14deg]" />
      </div>
    </section>
  );
}
