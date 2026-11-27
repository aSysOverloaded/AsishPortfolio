import type { Metadata, Viewport } from "next";
import { Inter, Pixelify_Sans, Press_Start_2P } from "next/font/google";
import "./globals.css";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-pixel", display: "swap" });
const head = Pixelify_Sans({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-head", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Asish Panda · Software Engineer",
  description:
    "Asish Panda, software engineer: LLM features with deterministic guardrails, TypeScript, Python and Go. A career map you can click through, with a short playable level at every stop.",
  keywords: ["Asish Panda", "software engineer", "AI agents", "LangGraph", "TypeScript", "portfolio"],
  authors: [{ name: "Asish Panda" }],
  openGraph: {
    title: "Asish Panda · Software Engineer",
    description: "A career map you can click through, with a short playable level at every stop.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#8fd3ff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pixel.variable} ${head.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
