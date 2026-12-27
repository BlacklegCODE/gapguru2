"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  BrainCircuit,
  Compass,
  Globe2,
  Orbit,
} from "lucide-react";
import { Floating3DScene } from "@/components/motion/Floating3DScene";
import { Roadmap3D } from "@/components/motion/Roadmap3D";
import { Tilt3DCard } from "@/components/motion/Tilt3DCard";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

gsap.registerPlugin(ScrollTrigger);

const MINDTRACE_STAGES = [
  {
    step: "01",
    title: "Investigate",
    desc: "Capture both your selected answer and the reasoning behind it.",
    badge: "Reasoning Capture",
    previewLabel: "Sample Student Input",
    previewText:
      "“I chose O(n) because the loop runs once, even though there is a nested lookup inside.”",
  },
  {
    step: "02",
    title: "Diagnose",
    desc: "Surface a likely misconception hypothesis backed by your own words.",
    badge: "Misconception Hypothesis",
    previewLabel: "AI Diagnosis",
    previewText:
      "Detected assumption: treating list membership (`x in arr`) as O(1) instead of O(n) inside a loop.",
  },
  {
    step: "03",
    title: "Challenge",
    desc: "Test your mental model with a targeted counterexample or analogy.",
    badge: "Counterexample",
    previewLabel: "Targeted Prompt",
    previewText:
      "“If `arr` has 100,000 items, how many comparisons happen on the worst-case iteration?”",
  },
  {
    step: "04",
    title: "Teach Back",
    desc: "Explain the corrected concept in your own words against a rubric.",
    badge: "Rubric Check",
    previewLabel: "Student Explanation",
    previewText:
      "“Scanning a list is O(n) per iteration, so n iterations make it O(n²); a set makes lookups O(1).”",
  },
  {
    step: "05",
    title: "Verify Transfer",
    desc: "Apply the concept to a fresh scenario to confirm understanding.",
    badge: "Transfer Check",
    previewLabel: "New Scenario",
    previewText:
      "“Optimize `find_duplicates(ids)` from O(n²) to O(n) using the same principle.”",
  },
  {
    step: "06",
    title: "Star Map",
    desc: "Track Corrected, Developing, and Unresolved concepts over time.",
    badge: "Mastery Status: Corrected",
    previewLabel: "Knowledge Node Updated",
    previewText:
      "Node `Time Complexity · Nested Lookups` transitioned from Unresolved → Corrected.",
  },
];

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroDemoChoice, setHeroDemoChoice] = useState<"on" | "on2" | null>(
    null
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("");
  const currentStage = MINDTRACE_STAGES[activeStage];

  useEffect(() => {
    const onScroll = () => {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-stagger]", {
        y: 32,
        opacity: 0,
        rotationX: -10,
        transformPerspective: 900,
        duration: 0.85,
        stagger: 0.1,
        ease: "power3.out",
      });

      gsap.to("[data-core-float]", {
        y: -16,
        rotationY: 8,
        rotationX: 5,
        duration: 4.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.from("[data-stage-card]", {
        scrollTrigger: {
          trigger: "[data-stages-grid]",
          start: "top 84%",
        },
        y: 38,
        opacity: 0,
        rotationX: -10,
        transformPerspective: 1000,
        duration: 0.75,
        stagger: 0.08,
        ease: "power2.out",
      });

      gsap.from("[data-showcase-panel]", {
        scrollTrigger: {
          trigger: "[data-showcase-panel]",
          start: "top 86%",
        },
        y: 40,
        opacity: 0,
        rotationX: -8,
        transformPerspective: 1100,
        duration: 0.8,
        ease: "power2.out",
      });

      gsap.utils.toArray<HTMLElement>("[data-scroll-focus]").forEach((sec) => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: sec,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.4,
            },
          })
          .fromTo(
            sec,
            { scale: 0.86, opacity: 0.4, filter: "blur(5px)" },
            { scale: 1.02, opacity: 1, filter: "blur(0px)", ease: "none", duration: 0.5 }
          )
          .to(sec, {
            scale: 0.86,
            opacity: 0.4,
            filter: "blur(5px)",
            ease: "none",
            duration: 0.5,
          });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-screen overflow-x-clip pt-16">
      <Floating3DScene />

      {/* Top Cyan Scroll-Progress Bar */}
      <div className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-0.5 bg-transparent">
        <div
          className="h-full origin-left bg-gradient-to-r from-cyan-400 to-indigo-500 shadow-[0_0_12px_rgba(34,211,238,0.75)] transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <header className="fixed left-0 right-0 top-0 z-40 border-b border-white/[0.08] bg-[#070a12]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/images/gapguru-logo.svg"
              alt="GapGuru Logo"
              width={32}
              height={32}
              className="rounded-lg"
            />
            <span className="font-mono text-sm font-semibold tracking-tight text-white">
              GapGuru
            </span>
          </div>

          <nav className="hidden items-center gap-5 md:flex">
            {[
              { id: "home", label: "Home" },
              { id: "roadmap", label: "Roadmap" },
              { id: "exam-rescue", label: "Exam Rescue" },
              { id: "faq", label: "FAQ & Help" },
              { id: "contact", label: "Contact" },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveNav(item.id);
                  const el = document.getElementById(item.id);
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    gsap.to(el, {
                      scale: 1,
                      opacity: 1,
                      filter: "blur(0px)",
                      duration: 0.35,
                      overwrite: "auto",
                    });
                  }
                }}
                className={`border-b-2 pb-0.5 text-xs font-medium transition-colors ${
                  activeNav === item.id
                    ? "border-cyan-400 text-cyan-300"
                    : "border-transparent text-slate-300 hover:text-cyan-300"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/mindtrace/map"
              className="hidden rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/40 sm:inline-flex"
            >
              Star Map
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/40"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
            >
              Open App
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="scroll-mt-24 relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-20 pt-14 sm:px-8 lg:grid-cols-12 lg:pt-20">
        <div className="space-y-6 lg:col-span-7">
          <p
            data-hero-stagger
            className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-400"
          >
            Personalised Learning with MINDTRACE
          </p>

          <h1
            data-hero-stagger
            className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Understand the{" "}
            <span className="font-editorial font-normal italic text-cyan-300">
              thinking.
            </span>
            <br />
            Transform the{" "}
            <span className="font-editorial font-normal italic text-indigo-300">
              learning.
            </span>
          </h1>

          <p
            data-hero-stagger
            className="max-w-xl text-base leading-relaxed text-slate-300"
          >
            Instead of just marking answers right or wrong, GapGuru investigates
            why you chose an answer, surfaces the underlying misconception,
            challenges it in{" "}
            <span className="font-mono text-sm text-cyan-200">
              English, हिंदी, or मराठी
            </span>
            , and verifies transfer mastery.
          </p>

          <div data-hero-stagger className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/mindtrace"
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
            >
              <BrainCircuit className="h-4 w-4" />
              Start MINDTRACE
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/mindtrace/map"
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:border-cyan-500/40"
            >
              <Orbit className="h-4 w-4 text-cyan-400" />
              Explore 3D Star Map
            </Link>
          </div>

          {/* Hero 5-Second Demo Mini-Widget */}
          <div
            data-hero-stagger
            className="glass-panel rounded-xl border-cyan-400/25 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                5-Second Diagnosis Demo
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Click an option
              </span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-slate-200">
              In Python, checking <code className="text-cyan-300">x in my_list</code> inside a{" "}
              <code className="text-cyan-300">for</code> loop of <code className="text-cyan-300">n</code> items is:
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHeroDemoChoice("on")}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                  heroDemoChoice === "on"
                    ? "border-rose-400/60 bg-rose-500/20 text-rose-200 [html.light_&]:bg-rose-100 [html.light_&]:text-rose-900"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-cyan-400/40"
                }`}
              >
                A. O(n)
              </button>
              <button
                type="button"
                onClick={() => setHeroDemoChoice("on2")}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                  heroDemoChoice === "on2"
                    ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 [html.light_&]:bg-emerald-100 [html.light_&]:text-emerald-900"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-cyan-400/40"
                }`}
              >
                B. O(n²)
              </button>
            </div>
            {heroDemoChoice && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                <span className="text-slate-300">
                  {heroDemoChoice === "on"
                    ? "MINDTRACE Diagnosis: List membership is O(n) per iteration, making the loop O(n²)."
                    : "Verified! Using a set instead of a list drops the lookup to O(1)."}
                </span>
                <Link
                  href="/mindtrace"
                  className="font-mono text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  Full Loop →
                </Link>
              </div>
            )}
          </div>

          <div
            data-hero-stagger
            className="grid grid-cols-3 gap-6 border-t border-white/[0.08] pt-6"
          >
            <div>
              <div className="font-mono text-lg font-bold text-cyan-300">
                6 Stages
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Investigate to Star Map
              </div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-indigo-300">
                100%
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Voice &amp; Multilingual Ready
              </div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-emerald-300">
                ∞ Topics
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Any subject or pasted notes
              </div>
            </div>
          </div>
        </div>

        {/* 3D Floating MINDTRACE Crystal Core */}
        <div className="perspective-1200 lg:col-span-5 lg:self-start lg:-mt-4">
          <Tilt3DCard intensity={14}>
            <div
              data-core-float
              className="preserve-3d relative mx-auto aspect-square w-full max-w-md"
            >
              <div className="pointer-events-none absolute inset-8 rounded-full bg-gradient-to-tr from-cyan-400/25 via-indigo-400/20 to-white/20 blur-3xl animate-pulse" />
              <Image
                src="/images/mindtrace-core.png"
                alt="MINDTRACE 3D Neural Core"
                fill
                className="object-contain brightness-110 contrast-110 drop-shadow-[0_0_50px_rgba(34,211,238,0.55)]"
              />
            </div>
          </Tilt3DCard>
        </div>
      </section>

      {/* 6-Stage MINDTRACE Pipeline */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
              How MINDTRACE Works
            </p>
      {/* Exam Rescue Spotlight */}
      <section id="exam-rescue" data-scroll-focus className="scroll-mt-24 relative z-10 mx-auto max-w-6xl px-4 pb-12 sm:px-8">
        <div
          className={`glass-panel flex flex-col items-start justify-between gap-6 rounded-2xl border-amber-400/25 p-6 transition-all sm:flex-row sm:items-center sm:p-8 ${
            activeNav === "exam-rescue"
              ? "ring-2 ring-amber-400/70 shadow-[0_0_36px_rgba(251,191,36,0.2)]"
              : ""
          }`}
        >
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 font-mono text-[11px] uppercase tracking-wider text-amber-300">
              New · Exam Rescue Mode
            </span>
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Last-minute exam prep?{" "}
              <span className="font-editorial font-normal italic text-amber-300">
                Rescue your weak spots
              </span>{" "}
              in minutes.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Upload or pick your upcoming exam topics and get a rapid-fire
              triage plan that targets high-yield misconceptions before test
              day.
            </p>
          </div>
          <Link
            href="/exam-rescue"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300"
          >
            Open Exam Rescue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How to Use GapGuru — 3D Moving Roadmap */}
      <section id="roadmap" data-scroll-focus className="scroll-mt-24 relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
              How It Works
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your 4-step{" "}
              <span className="font-editorial font-normal italic text-cyan-300">
                3D learning roadmap
              </span>
            </h2>
          </div>
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-cyan-300 hover:text-cyan-200"
          >
            Start Step 01 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <Roadmap3D />

        {/* Visual Topic & AI Core Showcase */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="glass-panel overflow-hidden rounded-2xl border-cyan-400/20">
            <div className="relative h-48 w-full">
              <Image
                src="/images/roadmap-neural-path.jpg"
                alt="Neural learning roadmap path"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                Adaptive Path
              </p>
              <p className="mt-1 text-sm text-slate-300">
                Every topic or pasted note maps into a guided diagnostic path.
              </p>
            </div>
          </div>

          <div className="glass-panel overflow-hidden rounded-2xl border-indigo-400/20">
            <div className="relative h-48 w-full">
              <Image
                src="/images/mindtrace-ai-core.jpg"
                alt="MINDTRACE AI neural core"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-300">
                MINDTRACE Core
              </p>
              <p className="mt-1 text-sm text-slate-300">
                Detects hidden misconceptions and updates your 3D Star Map live.
              </p>
            </div>
          </div>
        </div>
      </section>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Six steps from{" "}
              <span className="font-editorial font-normal italic text-cyan-300">
                misconception
              </span>{" "}
              to verified mastery
            </h2>
          </div>
          <Link
            href="/mindtrace"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Try it now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div
          data-stages-grid
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {MINDTRACE_STAGES.map((item, idx) => {
            const isActive = idx === activeStage;
            return (
              <Tilt3DCard key={item.step} intensity={6}>
                <button
                  type="button"
                  data-stage-card
                  aria-pressed={isActive}
                  onClick={() => setActiveStage(idx)}
                  className={`glass-panel glass-panel-hover h-full w-full rounded-xl p-5 text-left transition-all ${
                    isActive
                      ? "border-cyan-400/60 bg-cyan-950/20 shadow-[0_0_24px_rgba(34,211,238,0.12)]"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-cyan-400">
                      {item.step}
                    </span>
                    {isActive && (
                      <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                        Active
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                    {item.desc}
                  </p>
                </button>
              </Tilt3DCard>
            );
          })}
        </div>

        {/* Live Stage Mini-Preview */}
        <div className="glass-panel mt-6 rounded-xl border-cyan-400/25 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-cyan-400">
                STAGE {currentStage.step}
              </span>
              <span className="text-sm font-semibold text-white">
                {currentStage.title}
              </span>
            </div>
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[11px] text-cyan-300">
              {currentStage.badge}
            </span>
          </div>
          <p className="mt-3 font-mono text-xs uppercase tracking-wider text-slate-400">
            {currentStage.previewLabel}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
            {currentStage.previewText}
          </p>
        </div>
      </section>

      {/* Subject Showcase */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-8">
        <Tilt3DCard intensity={5}>
          <div
            data-showcase-panel
            className="glass-panel grid grid-cols-1 items-center gap-8 overflow-hidden rounded-xl p-6 sm:p-8 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-6">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Diagnostic assessments, multilingual tutoring, and a{" "}
                <span className="font-editorial font-normal italic text-cyan-300">
                  3D Star Map
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Start with a short diagnostic in Python, DBMS, or Statistics to
                uncover topic-level gaps, then resolve misconceptions in MINDTRACE
                and watch your Star Map update in real time.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-xs text-slate-300">
                  <Globe2 className="h-3.5 w-3.5 text-cyan-400" /> English · हिंदी · मराठी
                </span>
                <Link
                  href="/assessment"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/20"
                >
                  Take Diagnostic <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-60 overflow-hidden rounded-lg border border-white/[0.08] sm:h-72">
                <Image
                  src="/images/learning-nodes.jpg"
                  alt="Python, DBMS, and Statistics visual overview"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </Tilt3DCard>
      </section>

      {/* FAQ & Help + Contact Us */}
      <section
        id="faq"
        data-scroll-focus
        className="scroll-mt-24 relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-4 sm:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* FAQ & Help */}
          <div className="space-y-4 lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
              Help &amp; FAQ
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3 pt-2">
              {[
                {
                  q: "How is GapGuru different from a normal quiz app?",
                  a: "Instead of just marking answers right or wrong, MINDTRACE asks why you chose an answer, surfaces the exact misconception, and verifies mastery through Voice Teach-Back.",
                },
                {
                  q: "Can I study my own notes or custom topics?",
                  a: "Yes! On the Subjects page, you can type any topic or paste lecture notes or code, and GapGuru generates a tailored misconception diagnostic on the fly.",
                },
                {
                  q: "What is Exam Rescue Mode?",
                  a: "Exam Rescue gives you a rapid-fire triage plan for upcoming exams so you can fix high-yield weak spots in minutes.",
                },
                {
                  q: "Which languages are supported?",
                  a: "GapGuru supports English, हिंदी (Hindi), and मराठी (Marathi) across tutoring and Voice Teach-Back.",
                },
              ].map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="glass-panel rounded-xl border-white/10 p-4"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-white"
                    >
                      <span>{item.q}</span>
                      <span className="font-mono text-xs text-cyan-300">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contact Us */}
          <div id="contact" className="scroll-mt-24 lg:col-span-5">
            <div className="glass-panel rounded-2xl border-cyan-400/25 p-6">
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                Contact &amp; Support
              </p>
              <h3 className="mt-1.5 text-xl font-bold text-white">
                Need help or have feedback?
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Send us a quick note and our team will get back to you.
              </p>

              {contactSent ? (
                <div className="mt-5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-xs text-emerald-200">
                  Thanks for reaching out! Your message has been received.
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setContactSent(true);
                  }}
                  className="mt-4 space-y-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400 [html.light_&]:border-slate-300 [html.light_&]:bg-white [html.light_&]:text-slate-900"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Your email"
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400 [html.light_&]:border-slate-300 [html.light_&]:bg-white [html.light_&]:text-slate-900"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="How can we help?"
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 p-3.5 text-xs text-slate-100 outline-none focus:border-cyan-400 [html.light_&]:border-slate-300 [html.light_&]:bg-white [html.light_&]:text-slate-900"
                  />
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
                  >
                    Send Message <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
