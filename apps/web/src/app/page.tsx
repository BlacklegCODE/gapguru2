"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Plus } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const PROTOCOL_NODES = [
  { id: "01", label: "01 / INVESTIGATE", x: 64, y: 52 },
  { id: "02", label: "02 / DIAGNOSE", x: 210, y: 120 },
  { id: "03", label: "03 / CHALLENGE", x: 145, y: 215 },
  { id: "04", label: "04 / TEACH BACK", x: 295, y: 270 },
  { id: "05", label: "05 / VERIFY", x: 220, y: 365 },
  { id: "06", label: "06 / STAR MAP", x: 350, y: 420 },
];

const CAPABILITIES = [
  { title: "DIAGNOSTIC ENGINE", href: "/dashboard" },
  { title: "MISCONCEPTION LAB", href: "/dashboard" },
  { title: "MINDTRACE", href: "/dashboard" },
  { title: "MULTILINGUAL TUTOR", href: "/dashboard" },
  { title: "NEURAL STAR MAP", href: "/dashboard" },
];

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeCapability, setActiveCapability] = useState<number>(2);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScrollProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-reveal]", {
        y: 28,
        opacity: 0,
        duration: 0.85,
        stagger: 0.12,
        ease: "power3.out",
      });

      gsap.from("[data-briefing-reveal]", {
        scrollTrigger: {
          trigger: "[data-briefing-section]",
          start: "top 75%",
        },
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power2.out",
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div ref={rootRef} className="relative min-h-screen bg-[#09090b] text-[#e5e5e5]">
      {/* Right-Edge Tactical Scroll Rail */}
      <div className="pointer-events-none fixed right-3 top-1/2 z-50 hidden h-40 w-[2px] -translate-y-1/2 bg-white/10 md:block">
        <div
          className="w-full bg-[#d92323] shadow-[0_0_10px_#d92323] transition-all duration-150"
          style={{ height: `${Math.max(12, scrollProgress)}%` }}
        />
      </div>

      {/* Sticky Tactical Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3 group">
            <span className="flex h-7 w-7 items-center justify-center border border-[#d92323]/60 bg-[#d92323]/10 font-tactical-mono text-xs font-bold text-[#d92323]">
              GG
            </span>
            <span className="font-tactical-mono text-xs tracking-[0.22em] text-[#a1a1aa] uppercase transition-colors group-hover:text-white">
              GAPGURU <span className="text-white/30">/</span> MINDTRACE
            </span>
          </Link>

          <nav className="flex items-center gap-6 font-tactical-mono text-[11px] tracking-[0.2em] uppercase">
            <Link
              href="#briefing"
              className="hidden text-[#a1a1aa] transition-colors hover:text-white md:inline-block"
            >
              BRIEFING
            </Link>
            <Link
              href="#capabilities"
              className="hidden text-[#a1a1aa] transition-colors hover:text-white md:inline-block"
            >
              MODULES
            </Link>
            <Link
              href="/dashboard"
              className="hidden text-[#a1a1aa] transition-colors hover:text-white sm:inline-block"
            >
              WORKSPACE
            </Link>
            <Link
              href="/register"
              className="text-[#a1a1aa] transition-colors hover:text-white"
            >
              REGISTER
            </Link>
            <Link
              href="/login"
              className="border border-[#d92323]/70 bg-[#d92323]/15 px-3 py-1.5 text-[#ff3b3b] transition-all hover:bg-[#d92323] hover:text-white"
            >
              LOGIN
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative flex min-h-[88vh] flex-col items-center justify-center overflow-hidden border-b border-white/10 px-6 py-24 text-center">
        {/* Atmospheric Vignette & Crosshairs */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(217,35,35,0.16)_0%,rgba(9,9,11,0.92)_68%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#09090b] to-transparent" />

        <div className="relative z-10 max-w-5xl">
          <p
            data-hero-reveal
            className="mb-4 font-tactical-mono text-xs tracking-[0.35em] text-[#a1a1aa] uppercase"
          >
            NEURAL LEARNING &amp; MISCONCEPTION LAB // EN • HI • MR
          </p>

          <h1
            data-hero-reveal
            className="font-tactical-display text-[clamp(4.5rem,15vw,12rem)] leading-[0.88] tracking-tight text-[#d92323] uppercase drop-shadow-[0_0_35px_rgba(217,35,35,0.28)]"
          >
            GAPGURU
          </h1>

          <p
            data-hero-reveal
            className="mx-auto mt-6 max-w-xl font-tactical-mono text-xs leading-relaxed tracking-[0.12em] text-[#a1a1aa] uppercase sm:text-sm"
          >
            Understand the thinking. Transform the learning. Evidence-based
            misconception detection, teach-back verification, and adaptive AI
            tutoring.
          </p>

          <div
            data-hero-reveal
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 border border-[#d92323] bg-[#d92323] px-7 py-3.5 font-tactical-mono text-xs font-semibold tracking-[0.22em] text-white uppercase transition-all hover:bg-[#b91c1c]"
            >
              ENTER WORKSPACE <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 border border-white/20 bg-white/5 px-7 py-3.5 font-tactical-mono text-xs tracking-[0.22em] text-[#e5e5e5] uppercase transition-all hover:border-white/50 hover:bg-white/10"
            >
              STUDENT LOGIN
            </Link>
          </div>
        </div>
      </section>

      {/* Briefing + Tactical Route Map Section */}
      <section
        id="briefing"
        data-briefing-section
        className="mx-auto grid max-w-7xl grid-cols-1 gap-16 border-b border-white/10 px-6 py-24 lg:grid-cols-12 lg:items-center"
      >
        <div className="lg:col-span-6">
          <div
            data-briefing-reveal
            className="mb-5 flex items-center gap-4 font-tactical-mono text-[11px] tracking-[0.25em] text-[#71717a] uppercase"
          >
            <span className="flex items-center gap-2 text-[#d92323]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d92323]" />
              BRIEFING
            </span>
            <span>•</span>
            <span>RECORD 2612-A</span>
          </div>

          <h2
            data-briefing-reveal
            className="font-tactical-display text-6xl leading-[0.92] text-[#d92323] uppercase sm:text-7xl"
          >
            THE ROAD TO
            <br />
            MASTERY.
          </h2>

          <p
            data-briefing-reveal
            className="mt-6 max-w-lg text-sm leading-relaxed text-[#a1a1aa] sm:text-base"
          >
            Solve diagnostic challenges, surface hidden misconceptions, and
            verify real understanding through teach-back. GapGuru maps every
            concept you master on a living Star Map.
          </p>

          <p
            data-briefing-reveal
            className="mt-4 max-w-lg text-sm leading-relaxed text-[#71717a]"
          >
            Practice solo or with your AI tutor in English, Hindi, or Marathi.
            Every reasoning step is analyzed in real time.
          </p>

          <div data-briefing-reveal className="mt-9">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-3 border border-white/25 px-6 py-3 font-tactical-mono text-xs tracking-[0.22em] text-[#e5e5e5] uppercase transition-all hover:border-[#d92323] hover:bg-[#d92323]/10 hover:text-white"
            >
              MINDTRACE PROTOCOL
            </Link>
          </div>
        </div>

        {/* Tactical SVG Route Map */}
        <div
          data-briefing-reveal
          className="relative flex items-center justify-center lg:col-span-6"
        >
          <div className="relative w-full max-w-md border border-white/10 bg-[#0d0d10] p-6">
            <div className="mb-3 flex items-center justify-between font-tactical-mono text-[10px] tracking-[0.2em] text-[#71717a] uppercase">
              <span>VECTOR // COGNITIVE_PATH</span>
              <span className="text-[#d92323]">ACTIVE</span>
            </div>

            <svg
              viewBox="0 0 420 460"
              className="h-auto w-full"
              aria-label="MINDTRACE 6-step diagnostic route"
            >
              {/* Connecting Path */}
              <polyline
                fill="none"
                stroke="#d92323"
                strokeWidth="1.75"
                strokeOpacity="0.85"
                points={PROTOCOL_NODES.map((n) => `${n.x},${n.y}`).join(" ")}
              />

              {/* Nodes */}
              {PROTOCOL_NODES.map((node) => (
                <g key={node.id}>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="5"
                    fill="#d92323"
                    className="drop-shadow-[0_0_8px_rgba(217,35,35,0.9)]"
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="11"
                    fill="none"
                    stroke="#d92323"
                    strokeOpacity="0.3"
                  />
                  <text
                    x={node.x + 14}
                    y={node.y + 4}
                    fill="#d4d4d8"
                    fontSize="10"
                    fontFamily="var(--font-mono), monospace"
                    letterSpacing="0.14em"
                  >
                    {node.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      {/* Atmospheric Feature Strip */}
      <section className="mx-auto max-w-7xl border-b border-white/10 px-6 py-16">
        <div className="relative overflow-hidden border border-white/10 bg-gradient-to-br from-[#16161a] via-[#0e0e11] to-[#1a0b0b] p-8 sm:p-14">
          <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-end">
            <div>
              <p className="font-tactical-mono text-[11px] tracking-[0.25em] text-[#71717a] uppercase">
                03 <span className="mx-2 text-[#d92323]">/</span> NIGHT WATCH
                DIAGNOSTICS
              </p>
              <h3 className="mt-3 font-tactical-display text-4xl text-white uppercase sm:text-5xl">
                EVIDENCE-BASED MISCONCEPTION DETECTION
              </h3>
            </div>
            <Link
              href="/dashboard"
              aria-label="Open Diagnostics"
              className="flex h-11 w-11 shrink-0 items-center justify-center border border-white/20 text-white transition-colors hover:border-[#d92323] hover:bg-[#d92323]"
            >
              <Plus className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Massive Stacked Interactive Typography List */}
      <section
        id="capabilities"
        className="mx-auto max-w-7xl border-b border-white/10 px-6 py-24"
      >
        <div className="flex flex-col items-center text-center">
          {CAPABILITIES.map((item, idx) => {
            const isActive = activeCapability === idx;
            return (
              <Link
                key={item.title}
                href={item.href}
                onMouseEnter={() => setActiveCapability(idx)}
                className={`group relative block py-1 font-tactical-display text-[clamp(2.5rem,7.5vw,6.25rem)] leading-[0.95] uppercase transition-colors duration-200 ${
                  isActive
                    ? "text-[#d92323]"
                    : "text-[#e5e5e5]/85 hover:text-[#d92323]"
                }`}
              >
                {item.title}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Full-Bleed Crimson Footer / CTA */}
      <footer className="relative overflow-hidden bg-[#c81e1e] px-6 pb-8 pt-20 text-[#09090b]">
        <div className="mx-auto max-w-7xl text-center">
          <div className="select-none font-tactical-display text-[clamp(4.5rem,18vw,14rem)] leading-[0.82] tracking-tight text-[#09090b]/85 uppercase">
            MINDTRACE
          </div>

          <div className="mt-10 flex flex-col items-center gap-4">
            <p className="font-tactical-mono text-xs font-semibold tracking-[0.28em] text-[#09090b] uppercase">
              SYSTEM IS LIVE
            </p>
            <Link
              href="/dashboard"
              className="border border-[#09090b]/40 bg-[#09090b]/10 px-8 py-3.5 font-tactical-mono text-xs font-semibold tracking-[0.24em] text-[#09090b] uppercase transition-all hover:bg-[#09090b] hover:text-white"
            >
              OPEN WORKSPACE
            </Link>
          </div>

          <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-[#09090b]/20 pt-6 font-tactical-mono text-[11px] font-medium tracking-[0.2em] text-[#09090b]/80 uppercase">
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="hover:text-white">
                DASHBOARD
              </Link>
              <Link href="/login" className="hover:text-white">
                LOGIN
              </Link>
              <Link href="/register" className="hover:text-white">
                REGISTER
              </Link>
            </div>
            <button
              type="button"
              onClick={scrollToTop}
              className="cursor-pointer hover:text-white"
            >
              BACK TO TOP
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
