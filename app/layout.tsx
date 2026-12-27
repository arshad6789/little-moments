import type { Metadata, Viewport } from "next";
import "@fontsource/libre-caslon-display/latin-400.css";
import "@fontsource/libre-caslon-text/latin-400.css";
import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-600.css";
import "@fontsource/caveat/latin-400.css";
import "@fontsource/reenie-beanie/latin-400.css";
import "@fontsource/homemade-apple/latin-400.css";
import "@fontsource/la-belle-aurore/latin-400.css";
import "@fontsource/nothing-you-could-do/latin-400.css";
import "@fontsource/shadows-into-light/latin-400.css";
import "@fontsource/abril-fatface/latin-400.css";
import "@fontsource/limelight/latin-400.css";
import "@fontsource/anton/latin-400.css";
import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/sacramento/latin-400.css";
import "@fontsource/permanent-marker/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/special-elite/latin-400.css";
import "./globals.css";
import { Feedback } from "@/components/ui/Feedback";
import { Header } from "@/components/site/Header";

export const metadata: Metadata = {
  title: { default: "Little Moments, an instant photo studio", template: "%s | Little Moments" },
  description: "Turn your favourite moments into beautiful instant photographs and scrapbook pages. Free, private, and made entirely in your browser.",
  openGraph: { title: "Little Moments", description: "Make it feel like a memory.", type: "website" },
};
export const viewport: Viewport = { themeColor: "#f4ecdc", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only z-50 bg-leaf p-3 focus:not-sr-only focus:fixed">Skip to content</a>
        <Header />
        {children}
        <Feedback />
      </body>
    </html>
  );
}
