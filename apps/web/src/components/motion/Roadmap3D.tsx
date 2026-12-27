"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, BookOpen, BrainCircuit, Mic, Orbit } from "lucide-react";
import { Tilt3DCard } from "@/components/motion/Tilt3DCard";

gsap.registerPlugin(ScrollTrigger);

const ROADMAP_STEPS = [
  {
    step: "01",
    title: "Pick a Subject or Paste Notes",
    desc: "Choose Python, DBMS, or Statistics—or paste your own lecture notes or code on /subjects.",
    href: "/subjects",
    cta: "Open Subjects",
    icon: BookOpen,
  },
  {
    step: "02",
    title: "Answer & Share Reasoning",
    desc: "Select an answer and explain why you chose it so MINDTRACE can spot hidden assumptions.",
    href: "/mindtrace",
    cta: "Try MINDTRACE",
    icon: BrainCircuit,
  },
  {
    step: "03",
    title: "Challenge & Voice Teach-Back",
    desc: "Test your mental model with a counterexample, then speak your explanation using Voice Teach-Back.",
    href: "/mindtrace",
    cta: "Start Teach-Back",
    icon: Mic,
  },
  {
    step: "04",
    title: "Watch Your 3D Star Map Flip",
    desc: "Clear the rubric to flip your concept node from Unresolved to Corrected on the 3D Star Map.",
    href: "/mindtrace/map",
    cta: "View Star Map",
    icon: Orbit,
  },
];

export function Roadmap3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-roadmap-node]", {
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 80%",
        },
        y: 44,
        opacity: 0,
        rotationX: -14,
        transformPerspective: 1100,
        duration: 0.75,
        stagger: 0.12,
        ease: "power3.out",
      });

      gsap.fromTo(
        "[data-roadmap-beam]",
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 78%",
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="perspective-1200 relative">
      {/* Animated 3D Connecting Beam (Desktop) */}
      <div className="pointer-events-none absolute left-8 right-8 top-11 hidden h-0.5 origin-left bg-gradient-to-r from-cyan-400/20 via-cyan-400 to-indigo-500 lg:block" data-roadmap-beam />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        {ROADMAP_STEPS.map((item, idx) => {
          const Icon = item.icon;
          const isActive = idx === activeIdx;
          return (
            <Tilt3DCard key={item.step} intensity={8}>
              <div
                data-roadmap-node
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => setActiveIdx(idx)}
                className={`glass-panel glass-panel-hover relative flex h-full cursor-pointer flex-col justify-between rounded-2xl p-5 transition-all ${
                  isActive
                    ? "border-cyan-400/60 bg-cyan-950/20 shadow-[0_0_28px_rgba(34,211,238,0.14)] [html.light_&]:bg-cyan-50/90"
                    : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300 [html.light_&]:bg-cyan-100 [html.light_&]:text-cyan-800">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-cyan-400">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white [html.light_&]:text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400 [html.light_&]:text-slate-600">
                    {item.desc}
                  </p>
                </div>

                <Link
                  href={item.href}
                  className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-cyan-300 hover:text-cyan-200 [html.light_&]:text-cyan-700"
                >
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Tilt3DCard>
          );
        })}
      </div>
    </div>
  );
}
