import type { Metadata } from "next";
import { ScrapbookApp } from "@/components/scrapbook/ScrapbookApp";

export const metadata: Metadata = { title: "Scrapbook", description: "Arrange your instant prints with tape, flowers and handwriting, then download the page." };
export default function Page() {
  return <ScrapbookApp />;
}
