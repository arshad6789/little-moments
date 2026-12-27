import type { Metadata } from "next";
import { ReadApp } from "@/components/book/ReadApp";

export const metadata: Metadata = { title: "Open a flip book", description: "Open a Little Moments flip book file and turn its pages by hand." };
export default function Page() {
  return <ReadApp />;
}
