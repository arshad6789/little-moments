import type { Metadata } from "next";
import { BookApp } from "@/components/book/BookApp";

export const metadata: Metadata = { title: "Book", description: "Make a photo magazine from ready-made page styles, print it as a PDF, or send it as a flip book." };
export default function Page() {
  return <BookApp />;
}
