# Little Moments

An instant photo studio, scrapbook and photo book maker that runs entirely in the browser. No database, no login, no API keys, no environment variables.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run typecheck  # TypeScript only
npm run build      # production build
npm start          # serve the production build
```

## Put it online

### 1. GitHub

Create an empty repository on github.com (no README, no .gitignore), then in this folder:

```bash
git init
git add .
git commit -m "Little Moments"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/little-moments.git
git push -u origin main
```

### 2. Vercel

1. Go to vercel.com/new and import the `little-moments` repository.
2. Vercel detects Next.js. Leave every setting as it is; there are no environment variables.
3. Press Deploy. Each later `git push` to `main` redeploys.

## How it is organised

| Folder | What is in it |
| --- | --- |
| `app/` | Pages: home, studio, templates, scrapbook, about |
| `components/site/` | Homepage sections, header, footer |
| `components/studio/` | Photo editor, live preview, one panel per step |
| `components/scrapbook/` | Page editor, gestures, stickers, inspector |
| `components/book/` | Book editor, page strip, flip book preview, downloads |
| `components/editor/` | Panels and shortcuts shared by the scrapbook and the book |
| `components/ui/` | Buttons, sliders, dialogs, toasts |
| `lib/film/` | Film presets, processing engine, Web Worker |
| `lib/print/` | Film formats, frame renderer, captions, cropping |
| `lib/scrapbook/` | Papers, decorations, templates, page renderer |
| `lib/book/` | Page styles, ready-made books, PDF writer, flip book export and reader |
| `public/flipbook.js` | The page-turning viewer, also copied into every HTML download |
| `lib/store/` | App state and browser-only autosave |
| `lib/export.ts` | PNG, zip and share |

### Common changes

- Add or tune a film: `lib/film/presets.ts`
- Add a template: `lib/scrapbook/templates.ts`
- Add a book page style: `lib/book/styles.ts`; add a ready-made book: `lib/book/starters.ts`
- Add a sticker: write a draw function in `lib/scrapbook/decorations.ts` and list it in `DECORATIONS`
- Colours and fonts of the site: `app/globals.css`

## Printing a book

- **Print shop PDF**: pages in order at 300 dpi with 3 mm bleed on every side and the trim size marked. Order it as a stapled (saddle-stitched) booklet.
- **Fold at home PDF**: two pages per side, already in folding order. Print on both sides, flip on the short edge, stack, fold and staple. An A5 book uses A4 paper; an A4 book uses A3.

## Sharing a flip book

The HTML download is one self-contained file: a hardcover book in CSS 3D whose pages bend as they turn. The turn follows a sideways scroll, so it also works where scripts are blocked, such as the iPhone file preview (iOS 26 or later; older versions show the pages side by side). On WhatsApp, send the file as a document. Anyone can also open the file at `/read` on the site, which works on every phone. To send it as a link, put it in this project's `public/` folder, for example `public/books/priya.html`, and push. It opens at `https://your-site.vercel.app/books/priya.html`. Anyone with the link can see it, so choose a name that is hard to guess.

## Where work is saved

Photos and edits autosave to IndexedDB, which is storage inside the visitor's own browser. Nothing is sent to a server. Clearing browsing data removes it.

## Credits

Sample photos: Kodak Lossless True Color Image Suite, released by Kodak for unrestricted use; coffee cup by Rachel Michetti and cat by Stefan van der Walt, both CC0. Fonts: Fontsource (open licences). Icons: Lucide.

Not affiliated with Fujifilm or Polaroid.
