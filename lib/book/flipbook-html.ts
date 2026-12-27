/**
 * The downloadable flip book. With scripts, it runs the same viewer as the app.
 * Without them (an iPhone's file preview, some mail apps) the pages still turn:
 * a sideways swipe scrolls, and CSS ties each page's turn to that scroll. Older
 * browsers that can't do that get the pages side by side, one per swipe.
 */
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const CSS = `
html, body { margin: 0; height: 100%; overflow: hidden; background: #dccdb3; color: #35261c; font-family: Georgia, "Times New Roman", serif; }
body { background-image: radial-gradient(120% 90% at 30% 15%, rgba(255,250,238,.55), transparent 60%); }
#book { position: fixed; inset: 0; display: none; }
.live #book { display: block; }
.live .pages, .live .hint { display: none; }

.pages { height: 100vh; height: 100dvh; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; }
.pages::-webkit-scrollbar { display: none; }
.track { display: flex; height: 100%; width: max-content; }
.stage { display: contents; }
.leaf { flex: none; width: 100vw; height: 100%; display: grid; place-items: center; box-sizing: border-box; padding-bottom: 56px; scroll-snap-align: center; scroll-snap-stop: always; }
.sheet { position: relative; width: min(100vw - 28px, (100vh - 110px) * .7071); }
.sheet img { display: block; width: 100%; height: auto; box-shadow: 0 6px 22px rgba(62,42,24,.32); }
.back, .cast, .bend, .stop { display: none; }
.hint { position: fixed; left: 0; right: 0; bottom: max(14px, env(safe-area-inset-bottom)); margin: 0; padding: 0 16px; text-align: center; font-size: 15px; line-height: 1.4; z-index: 999; }
.hint a { color: inherit; }

@supports (animation-timeline: --book) {
  @media (prefers-reduced-motion: no-preference) {
    .pages { scroll-timeline: --book x; }
    .track { display: block; position: relative; width: calc(var(--n) * 100vw); }
    .stage { display: block; position: sticky; left: 0; width: 100vw; height: 100%; perspective: 2200px; perspective-origin: 50% 42%; overflow: hidden; }
    .leaf { position: absolute; inset: 0; width: auto; scroll-snap-align: none; }
    .stop { display: block; position: absolute; top: 0; width: 100vw; height: 100%; scroll-snap-align: start; scroll-snap-stop: always; pointer-events: none; }
    .leaf, .sheet { transform-style: preserve-3d; }
    .sheet { transform-origin: 0 50%; }
    .sheet img { backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: none; }
    /* Pages are all one size, so the bottom one casts the shadow for the stack. */
    .leaf:last-child .sheet img { box-shadow: 0 6px 22px rgba(62,42,24,.32); }
    .turns { animation: turn 1s linear both; animation-timeline: --book; }
    .back, .cast, .bend { display: block; position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
    .back { transform: rotateY(180deg); background: linear-gradient(270deg, rgba(60,38,18,.34), rgba(60,38,18,.06) 22%, rgba(255,255,255,.3) 45%, rgba(60,38,18,.12)), #f4ede0; }
    .cast { background: linear-gradient(90deg, rgba(30,18,8,.7), rgba(30,18,8,.28)); opacity: 0; animation: cast 1s linear both; animation-timeline: --book; }
    .bend { background: linear-gradient(90deg, rgba(30,18,8,.45), rgba(255,255,255,.3) 30%, rgba(30,18,8,.3)); opacity: 0; animation: bend 1s linear both; animation-timeline: --book; }
  }
}
@keyframes turn { 0% { transform: rotateY(0deg); } 45% { transform: rotateY(-80deg) skewY(-2.5deg); } 99.9% { visibility: visible; } 100% { transform: rotateY(-180deg); visibility: hidden; } }
@keyframes cast { 0% { opacity: 1; } 100% { opacity: 0; } }
@keyframes bend { 0% { opacity: 0; } 100% { opacity: 1; } }
`;

export interface FlipbookPage {
  src: string;
  width: number;
  height: number;
}

/** Returned in pieces, so a long book never has to exist as one enormous string. */
export function flipbookHtml(title: string, pages: FlipbookPage[], script: string, readUrl: string): string[] {
  const n = pages.length, name = escape(title || "Little Moments book");
  const at = (i: number) => `${((i / Math.max(1, n - 1)) * 100).toFixed(3)}%`;
  return [
    `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${name}</title>
<style>${CSS}</style>
</head>
<body>
<div id="book"></div>
<main class="pages" aria-label="${name}" tabindex="0"><div class="track" style="--n:${n}"><div class="stage">
`,
    ...pages.map((p, i) => {
      const last = i === n - 1, range = `animation-range:${at(i)} ${at(i + 1)}`;
      return `<div class="leaf" style="z-index:${n - i}"><div class="sheet${last ? "" : " turns"}"${last ? "" : ` style="${range}"`}><img alt="Page ${i + 1}" width="${p.width}" height="${p.height}" src="${p.src}">${i ? `<i class="cast" style="animation-range:${at(i - 1)} ${at(i)}"></i>` : ""}${last ? "" : `<i class="bend" style="${range}"></i><i class="back"></i>`}</div></div>\n`;
    }),
    `</div>${pages.map((_, i) => `<i class="stop" style="left:${i * 100}vw"></i>`).join("")}</div></main>
<p class="hint">Swipe sideways to turn the pages.<br>To turn them by hand, <a href="${escape(readUrl)}">open this file here</a>.</p>
<script>${script.replace(/<\/script/gi, "<\\/script")}</script>
<script>
document.documentElement.className = "live";
LittleFlipbook.mount(document.getElementById("book"), {
  title: document.title,
  pages: Array.prototype.map.call(document.querySelectorAll(".pages img"), function (i) { return i.src; })
});
</script>
</body>
</html>
`,
  ];
}
