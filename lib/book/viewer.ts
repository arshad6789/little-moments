/** The viewer is one plain script, because every download carries the very same file inside it. */
export interface Flipbook {
  mount(el: HTMLElement, o: { pages: string[]; title?: string; board?: string; keys?: "focus" | "window" }): { destroy(): void };
  /** The whole downloadable file, in pieces, so a long book never has to exist as one enormous string. */
  document(o: { pages: { src: string }[]; title: string; board?: string; script: string; readUrl: string }): string[];
  boardFrom(src: string): Promise<string>;
}

declare global {
  interface Window {
    LittleFlipbook?: Flipbook;
  }
}

let loading: Promise<Flipbook> | null = null;
export function loadViewer(): Promise<Flipbook> {
  if (window.LittleFlipbook) return Promise.resolve(window.LittleFlipbook);
  return (loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/flipbook.js";
    s.onload = () => resolve(window.LittleFlipbook!);
    s.onerror = () => { loading = null; reject(new Error("The flip book couldn't be put together. Check your connection and try again.")); };
    document.head.appendChild(s);
  }));
}

const IMAGE = "data:image/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+";

/** Takes only the page images, title and cover colour from a downloaded book. Nothing in the file is run. */
export function parseFlipbook(html: string): { title: string; pages: string[]; board?: string } | null {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const title = doc.title || "Flip book";
  const css = [...doc.querySelectorAll("style")].map((s) => s.textContent ?? "").join("\n");
  const found = [...css.matchAll(new RegExp(`\\.lb-p(\\d+)\\{background-image:url\\((${IMAGE})\\)\\}`, "g"))].sort((a, b) => Number(a[1]) - Number(b[1])).map((m) => m[2]);
  // Books downloaded before the hardcover viewer kept their pages as plain images.
  const pages = found.length ? found : [...doc.querySelectorAll(".pages img")].map((i) => i.getAttribute("src") ?? "").filter((s) => new RegExp(`^${IMAGE}$`).test(s));
  const board = /--board:(#[0-9a-f]{6})/i.exec(doc.querySelector(".lb")?.getAttribute("style") ?? "")?.[1];
  return pages.length ? { title, pages, board } : null;
}
