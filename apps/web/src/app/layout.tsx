import type { Metadata } from "next";
import "./globals.css";
import { AppStateProvider } from "@/context/AppStateContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LenisGsapProvider } from "@/components/motion/LenisGsapProvider";

export const metadata: Metadata = {
  title: "GAPGURU // MINDTRACE — Tactical Learning & Misconception Lab",
  description:
    "Understand the thinking. Transform the learning. AI-powered diagnostic assessments, MINDTRACE misconception detection, and multilingual tutoring.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#09090b] font-sans text-[#e5e5e5] antialiased selection:bg-[#d92323]/35 selection:text-white">
        {/* Global Tactical Obsidian + Film Grain Overlay */}
        <div className="pointer-events-none fixed inset-0 -z-20 bg-[#09090b]">
          <div className="tactical-grid absolute inset-0 opacity-45" />
          <div className="film-grain absolute inset-0 opacity-[0.04]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(217,35,35,0.12),transparent_55%)]" />
        </div>

        <ThemeProvider>
          <AppStateProvider>
            <LenisGsapProvider>{children}</LenisGsapProvider>
          </AppStateProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
