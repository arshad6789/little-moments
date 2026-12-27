import type { Metadata } from "next";
import { StudioApp } from "@/components/studio/StudioApp";

export const metadata: Metadata = { title: "Studio", description: "Turn your photos into instant prints: choose a format, a film, a frame and a caption, then download." };
export default function Page() {
  return <StudioApp />;
}
