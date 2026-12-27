/**
 * A small PDF writer for pages made of JPEGs. Writing it out by hand keeps the
 * app free of a large dependency, and the images go in untouched.
 */
export interface PageImage {
  blob: Blob;
  width: number;
  height: number;
}
export interface PdfPage {
  /** Points; 72 to the inch. */
  width: number;
  height: number;
  /** The size after trimming, when the page carries bleed. */
  trim?: [number, number, number, number];
  images: { image: PageImage; x: number; y: number; width: number; height: number }[];
}

export const mm = (v: number) => (v * 72) / 25.4;
const n = (v: number) => String(Math.round(v * 1000) / 1000);
/** UTF-16 hex, so titles can hold any script or emoji. */
const pdfText = (s: string) => `<FEFF${[...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("").toUpperCase()}>`;

export function buildPdf(title: string, pages: PdfPage[], { spreads = false }: { spreads?: boolean } = {}): Blob {
  const parts: BlobPart[] = [];
  const offsets: number[] = [];
  const enc = new TextEncoder();
  let size = 0;
  const put = (p: string | Blob | Uint8Array<ArrayBuffer>) => {
    const b = typeof p === "string" ? enc.encode(p) : p;
    parts.push(b);
    size += b instanceof Blob ? b.size : b.byteLength;
  };
  const object = (id: number, dict: string, stream?: Blob | string) => {
    offsets[id] = size;
    put(`${id} 0 obj\n${dict}\n`);
    if (stream !== undefined) {
      put("stream\n");
      put(stream);
      put("\nendstream\n");
    }
    put("endobj\n");
  };

  put(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])); // %PDF-1.4 and a binary marker

  // 1 catalog, 2 page tree, 3 info, then images, then two objects per page.
  const images = [...new Set(pages.flatMap((p) => p.images.map((i) => i.image)))];
  const imageId = new Map(images.map((img, i) => [img, 4 + i]));
  const first = 4 + images.length;
  object(1, `<< /Type /Catalog /Pages 2 0 R /PageLayout /${spreads ? "TwoPageRight" : "SinglePage"} /ViewerPreferences << /DisplayDocTitle true >> >>`);
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(" ")}] >>`);
  object(3, `<< /Title ${pdfText(title)} /Creator (Little Moments) >>`);
  for (const img of images)
    object(imageId.get(img)!, `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.blob.size} >>`, img.blob);
  pages.forEach((p, i) => {
    const media = `[0 0 ${n(p.width)} ${n(p.height)}]`;
    const used = [...new Set(p.images.map((x) => imageId.get(x.image)!))];
    // PDF measures from the bottom left.
    const draw = p.images.map((x) => `q ${n(x.width)} 0 0 ${n(x.height)} ${n(x.x)} ${n(p.height - x.y - x.height)} cm /I${imageId.get(x.image)} Do Q`).join("\n");
    object(first + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox ${media}${p.trim ? ` /BleedBox ${media} /TrimBox [${p.trim.map(n).join(" ")}]` : ""} /Resources << /XObject << ${used.map((id) => `/I${id} ${id} 0 R`).join(" ")} >> >> /Contents ${first + i * 2 + 1} 0 R >>`);
    object(first + i * 2 + 1, `<< /Length ${draw.length} >>`, draw);
  });

  const start = size, count = first + pages.length * 2;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => `${String(offsets[i + 1]).padStart(10, "0")} 00000 n \n`).join("")}`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
