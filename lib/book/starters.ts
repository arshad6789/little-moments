import type { Album, Doc } from "@/lib/scrapbook/types";
import { blankPage, pageFromStyle, slotCount, styleById } from "./styles";

export interface Starter {
  id: string;
  name: string;
  note: string;
  title: string;
  /** Page style ids in reading order; "blank" leaves an empty page. */
  pages: string[];
}

/** Page counts are multiples of four, which is what a stapled magazine needs. */
export const STARTERS: Starter[] = [
  { id: "friends", name: "Best friends magazine", note: "Loud, pink and full of evidence", title: "Bestie",
    pages: ["cover-bestie", "torn-trio", "torn-headline", "four-and-note", "camera-roll", "now-playing", "messages", "cutouts", "ten-things", "scatter", "photo-booth", "six-tiles", "blue-check", "mixtape", "credits", "back-cover"] },
  { id: "birthday", name: "Birthday edition", note: "They are the cover star this year", title: "The birthday edition",
    pages: ["cover-star", "contents", "wishes", "five-mosaic", "profile", "camera-roll", "hearts", "interview", "contact-sheet", "doodled", "bubbles", "then-now", "six-tiles", "letter", "to-be-continued", "back-cover"] },
  { id: "love", name: "Love story", note: "Pressed flowers and a long letter", title: "The book of us",
    pages: ["cover-scrap", "pressed", "full-quote", "hearts", "letter", "now-playing", "blue-check", "arches", "torn-headline", "postcards", "cut-letters", "two-halves", "photo-booth", "framed", "to-be-continued", "back-cover"] },
  { id: "travel", name: "Travel diary", note: "Postcards, film strips and big skies", title: "The long way round",
    pages: ["cover-quiet", "contents", "postcards", "full-quote", "big-and-three", "film-diary", "photo-wall", "torn-headline", "scatter", "interview", "two-halves", "contact-sheet", "five-mosaic", "framed", "credits", "back-cover"] },
  { id: "year", name: "The year in photos", note: "Twelve months, calmly laid out", title: "Ordinary days",
    pages: ["cover-quiet", "twelve-months", "big-and-three", "full-quote", "arches", "photo-wall", "now-playing", "cut-letters", "six-tiles", "two-halves", "to-be-continued", "back-cover"] },
  { id: "zine", name: "Little zine", note: "Eight pages, done in an evening", title: "Sweet nothings",
    pages: ["cover-sweet", "four-and-note", "wishes", "now-playing", "ten-things", "scatter", "doodled", "back-cover"] },
  { id: "blank", name: "Blank book", note: "A cover, a back and paper in between", title: "Untitled book", pages: ["cover-quiet", "blank", "blank", "back-cover"] },
];

export const starterPage = (id: string): Doc => (id === "blank" ? blankPage() : pageFromStyle(styleById(id)));
export const albumFromStarter = (s: Starter): Album => ({ title: s.title, paper: "a4", pages: s.pages.map(starterPage) });
export const starterPhotos = (s: Starter) => s.pages.reduce((n, id) => n + (id === "blank" ? 0 : slotCount(styleById(id))), 0);
