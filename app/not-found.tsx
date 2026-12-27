import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-[70svh] place-items-center px-5 text-center">
      <div>
        <h1 className="font-display text-5xl">This page isn’t in the album</h1>
        <p className="mt-3 text-bark">The link may be old or mistyped.</p>
        <Link href="/" className={`${buttonClass()} mt-6`}>Go to the homepage</Link>
      </div>
    </main>
  );
}
