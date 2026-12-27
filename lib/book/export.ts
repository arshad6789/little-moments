import { PAGE_SIZES, PAPER, type Album, type Doc } from "@/lib/scrapbook/types";
import { renderPage, type FindPhoto } from "@/lib/scrapbook/render";
import { cropGeometry } from "@/lib/print/crop";
import { pictureRect } from "@/lib/scrapbook/picture";
import { freeCanvas } from "@/lib/utils";
import { buildPdf, mm, type PageImage, type PdfPage } from "./pdf";
import { blankPage } from "./styles";

const PAGE = PAGE_SIZES.book;
export const BLEED_MM = 3;

export type PdfKind = "shop" | "booklet" | "screen";
export const PDF_KINDS: { id: PdfKind; name: string; note: string }[] = [
  { id: "shop", name: "For a print shop", note: "Pages in order, 300 dpi, with 3 mm bleed" },
  { id: "booklet", name: "To print and fold at home", note: "Two pages a side, in folding order" },
  { id: "screen", name: "To read on a screen", note: "Small file, easy to send" },
];

interface Progress {
  signal?: AbortSignal;
  onPage?: (done: number, total: number) => void;
}

export function toJpeg(c: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("This page was too large for the device. Close other tabs and try again."))), "image/jpeg", quality));
}

/** Renders pages one at a time, so only one full-size page is ever in memory. */
export async function renderPages(pages: Doc[], find: FindPhoto, opts: { scale: number; jpeg: number; quality: "full" | "preview"; bleed?: number } & Progress): Promise<PageImage[]> {
  const out: PageImage[] = [];
  for (const [i, p] of pages.entries()) {
    opts.signal?.throwIfAborted();
    opts.onPage?.(i, pages.length);
    const c = await renderPage(p, find, { scale: opts.scale, quality: opts.quality, bleed: opts.bleed, signal: opts.signal });
    out.push({ blob: await toJpeg(c, opts.jpeg), width: c.width, height: c.height });
    freeCanvas(c);
  }
  opts.onPage?.(pages.length, pages.length);
  return out;
}

/** Folded sheets carry four pages each. Blanks go in just before the back cover. */
export function padToFour(pages: Doc[]): Doc[] {
  const extra = (4 - (pages.length % 4)) % 4;
  return extra ? [...pages.slice(0, -1), ...Array.from({ length: extra }, blankPage), pages[pages.length - 1]] : pages;
}

export async function exportPdf(album: Album, find: FindPhoto, kind: PdfKind, progress: Progress): Promise<Blob> {
  const [wmm, hmm] = PAPER[album.paper].mm;
  const w = mm(wmm), h = mm(hmm);
  if (kind === "screen") {
    const images = await renderPages(album.pages, find, { scale: 1.1, jpeg: 0.84, quality: "full", ...progress });
    return buildPdf(album.title, images.map((image) => ({ width: w, height: h, images: [{ image, x: 0, y: 0, width: w, height: h }] })), { spreads: true });
  }
  const scale = (wmm / 25.4) * 300 / PAGE.w;
  if (kind === "shop") {
    const images = await renderPages(album.pages, find, { scale, jpeg: 0.93, quality: "full", bleed: (BLEED_MM / wmm) * PAGE.w, ...progress });
    const b = mm(BLEED_MM);
    return buildPdf(album.title, images.map((image): PdfPage => ({ width: w + b * 2, height: h + b * 2, trim: [b, b, b + w, b + h], images: [{ image, x: 0, y: 0, width: w + b * 2, height: h + b * 2 }] })), { spreads: true });
  }
  const pages = padToFour(album.pages);
  const images = await renderPages(pages, find, { scale, jpeg: 0.93, quality: "full", ...progress });
  const side = (left: number, right: number): PdfPage => ({
    width: w * 2, height: h,
    images: [{ image: images[left], x: 0, y: 0, width: w, height: h }, { image: images[right], x: w, y: 0, width: w, height: h }],
  });
  const sheets: PdfPage[] = [];
  for (let s = 0; s < pages.length / 4; s++) sheets.push(side(pages.length - 1 - 2 * s, 2 * s), side(2 * s + 1, pages.length - 2 - 2 * s));
  return buildPdf(album.title, sheets);
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const dataUrl = (b: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result as string);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(b);
});

/** One self-contained file: every page, plus the same page-turning code the preview uses. */
export async function exportFlipbook(album: Album, find: FindPhoto, progress: Progress): Promise<Blob> {
  const res = await fetch("/flipbook.js");
  if (!res.ok) throw new Error("The flip book couldn't be put together. Check your connection and try again.");
  const script = (await res.text()).replace(/<\/script/gi, "<\\/script");
  const images = await renderPages(album.pages, find, { scale: 1.1, jpeg: 0.84, quality: "full", ...progress });
  const title = escape(album.title || "Little Moments book");
  const parts: BlobPart[] = [`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<style>
html, body { margin: 0; height: 100%; background: #dccdb3; color: #35261c; font-family: Georgia, "Times New Roman", serif; }
body { background-image: radial-gradient(120% 90% at 30% 15%, rgba(255,250,238,.55), transparent 60%); background-attachment: fixed; }
/* Shown as a plain scroll of pages wherever scripts can't run. */
.pages { max-width: 720px; margin: 0 auto; padding: 24px 16px; }
.pages img { display: block; width: 100%; height: auto; margin: 0 0 20px; box-shadow: 0 6px 22px rgba(62,42,24,.3); }
.live .pages { display: none; }
.live, .live body { overflow: hidden; }
#book { position: fixed; inset: 0; display: none; }
.live #book { display: block; }
</style>
</head>
<body>
<div id="book"></div>
<main class="pages" aria-label="${title}">
`];
  for (const [i, img] of images.entries()) parts.push(`<img alt="Page ${i + 1}" width="${img.width}" height="${img.height}" src="${await dataUrl(img.blob)}">\n`);
  parts.push(`</main>
<script>${script}</script>
<script>
document.documentElement.className = "live";
LittleFlipbook.mount(document.getElementById("book"), {
  title: document.title,
  pages: Array.prototype.map.call(document.querySelectorAll(".pages img"), function (i) { return i.src; })
});
</script>
</body>
</html>
`);
  return new Blob(parts, { type: "text/html" });
}

/** Pages holding a photo that would print below about 130 dpi at this paper size. */
export function softPages(album: Album, find: FindPhoto): number[] {
  const inches = PAPER[album.paper].mm[0] / 25.4 / PAGE.w;
  return album.pages.flatMap((d, i) =>
    d.els.some((e) => {
      const p = e.type === "picture" ? find(e.photoId) : undefined;
      if (e.type !== "picture" || !p) return false;
      const r = pictureRect(e.frame, e.w, e.h), g = cropGeometry(p.width, p.height, e.crop, r.w, r.h);
      return (e.crop.rotate % 2 ? p.height : p.width) / (g.dw * inches) < 130;
    }) ? [i + 1] : [],
  );
}
