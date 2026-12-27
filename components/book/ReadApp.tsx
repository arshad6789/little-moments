"use client";
import { useRef, useState } from "react";
import { BookOpen, X } from "lucide-react";
import { errorText } from "@/lib/store/feedback";
import { Button, IconButton } from "@/components/ui/Button";
import { FlipBook } from "./FlipBook";

/** Takes only the page images and the title from the file. Nothing in it is run, and nothing is uploaded. */
async function readBook(file: File) {
  const doc = new DOMParser().parseFromString(await file.text(), "text/html");
  const pages = [...doc.querySelectorAll<HTMLImageElement>(".pages img")].map((i) => i.getAttribute("src") ?? "").filter((s) => /^data:image\/(jpeg|png|webp);base64,/.test(s));
  if (!pages.length) throw new Error(`"${file.name}" isn't a Little Moments flip book. Choose the .html file you downloaded or were sent.`);
  return { title: doc.title || "Flip book", pages };
}

export function ReadApp() {
  const input = useRef<HTMLInputElement>(null);
  const [book, setBook] = useState<{ title: string; pages: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const open = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      setBook(await readBook(f));
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };
  if (book)
    return (
      <main id="main" className="linen fixed inset-0 z-50">
        <h1 className="sr-only">{book.title}</h1>
        <FlipBook pages={book.pages} title={book.title} className="absolute inset-0" />
        <div className="absolute right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,env(safe-area-inset-top))] rounded-lg bg-leaf/85"><IconButton label="Close book" icon={X} tipSide="left" onClick={() => setBook(null)} /></div>
      </main>
    );
  return (
    <main id="main" className={`linen grid min-h-[calc(100dvh-3.5rem-1px)] place-items-center p-5 ${over ? "outline-2 -outline-offset-8 outline-dashed outline-ink" : ""}`}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); open(e.dataTransfer.files[0]); }}>
      <div className="w-full max-w-md rounded-[4px] bg-[#fbfaf6] p-6 shadow-card">
        <h1 className="font-display text-3xl">Open a flip book</h1>
        <p className="mt-1 text-bark">Choose the .html file you downloaded or were sent. On an iPhone it is usually in Files, under Downloads. It opens on your device and isn’t uploaded.</p>
        <Button icon={BookOpen} className="mt-5 w-full" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Opening" : "Choose file"}</Button>
        <input ref={input} type="file" accept=".html,.htm,text/html" hidden data-testid="read" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; open(f); }} />
        {error && <p role="alert" className="mt-3 text-brick">{error}</p>}
      </div>
    </main>
  );
}
