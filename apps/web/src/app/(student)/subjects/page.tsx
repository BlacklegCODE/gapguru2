"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, BrainCircuit, Sparkles } from "lucide-react";
import { useAppState } from "@/context/AppStateContext";
import { getMasteryBand } from "@/data/mockCurriculum";
import { apiClient } from "@/lib/api/client";
import { Tilt3DCard } from "@/components/motion/Tilt3DCard";

const QUICK_TOPICS = ["Quantum Entanglement", "React useEffect", "Supply & Demand"];

export default function SubjectsPage() {
  const router = useRouter();
  const { subjects } = useAppState();
  const [inputMode, setInputMode] = useState<"topic" | "notes">("topic");
  const [customTopic, setCustomTopic] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");

  const handleGenerateTopic = async (topicName?: string) => {
    const target = (topicName ?? customTopic).trim();
    const notes = sourceText.trim();
    if (inputMode === "topic" && target.length < 2) return;
    if (inputMode === "notes" && notes.length < 15) return;
    setGenError("");
    setGenerating(true);
    try {
      const res = await apiClient.generateCustomMindtraceTopic(
        inputMode === "topic" ? target : "Custom Notes",
        "Undergraduate",
        inputMode === "notes" ? notes : undefined
      );
      sessionStorage.setItem("gapguru_custom_topic", JSON.stringify(res));
      router.push("/mindtrace?custom=1");
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Could not generate topic.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-cyan-300">
            Catalogue
          </p>
          <h1 className="mt-1 text-3xl font-bold text-white">
            Subjects & Topics
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Select a subject to run a diagnostic MCQ or launch MINDTRACE on a specific topic.
          </p>
        </div>
        <Link
          href="/assessment"
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
        >
          Start Diagnostic Assessment
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Learn Any Topic Bar */}
      <div className="glass-panel rounded-2xl border-cyan-400/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="custom-topic-input"
            className="font-mono text-xs uppercase tracking-wider text-cyan-300"
          >
            Learn Any Topic (AI-Generated MINDTRACE)
          </label>
          <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-950/70 p-0.5 [html.light_&]:border-slate-300 [html.light_&]:bg-slate-100">
            <button
              type="button"
              onClick={() => setInputMode("topic")}
              className={`rounded-md px-3 py-1 font-mono text-[11px] transition ${
                inputMode === "topic"
                  ? "bg-cyan-500/25 text-cyan-200 [html.light_&]:bg-cyan-600 [html.light_&]:text-white"
                  : "text-slate-400 hover:text-slate-200 [html.light_&]:text-slate-600"
              }`}
            >
              Enter Topic
            </button>
            <button
              type="button"
              onClick={() => setInputMode("notes")}
              className={`rounded-md px-3 py-1 font-mono text-[11px] transition ${
                inputMode === "notes"
                  ? "bg-cyan-500/25 text-cyan-200 [html.light_&]:bg-cyan-600 [html.light_&]:text-white"
                  : "text-slate-400 hover:text-slate-200 [html.light_&]:text-slate-600"
              }`}
            >
              Paste Notes / Code
            </button>
          </div>
        </div>

        {inputMode === "topic" ? (
          <>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                id="custom-topic-input"
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleGenerateTopic();
                }}
                placeholder="Type any topic (e.g. Organic Chemistry SN1 vs SN2, Binary Search)..."
                className="flex-1 rounded-xl border border-slate-700/80 bg-slate-950/80 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-400 [html.light_&]:border-slate-300 [html.light_&]:bg-white [html.light_&]:text-slate-900"
              />
              <button
                type="button"
                disabled={customTopic.trim().length < 2 || generating}
                onClick={() => handleGenerateTopic()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-45"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {generating ? "Generating..." : "Launch MINDTRACE"}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-slate-400">Try:</span>
              {QUICK_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={generating}
                  onClick={() => {
                    setCustomTopic(t);
                    handleGenerateTopic(t);
                  }}
                  className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 [html.light_&]:border-slate-300 [html.light_&]:bg-slate-100 [html.light_&]:text-slate-700"
                >
                  {t}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-3 space-y-2.5">
            <textarea
              id="custom-topic-input"
              rows={3}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste lecture notes, a syllabus snippet, or a code block—GapGuru will find the trickiest misconception trap..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 p-3.5 text-sm text-slate-100 outline-none focus:border-cyan-400 [html.light_&]:border-slate-300 [html.light_&]:bg-white [html.light_&]:text-slate-900"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setSourceText(
                    "def add_item(item, target=[]):\n    target.append(item)\n    return target"
                  )
                }
                className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50 [html.light_&]:border-slate-300 [html.light_&]:bg-slate-100 [html.light_&]:text-slate-700"
              >
                Sample: Python Mutable Default
              </button>
              <button
                type="button"
                disabled={sourceText.trim().length < 15 || generating}
                onClick={() => handleGenerateTopic()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-45"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {generating ? "Extracting Trap..." : "Extract Misconception & Launch"}
              </button>
            </div>
          </div>
        )}
        {genError && (
          <p className="mt-2 text-xs text-rose-400 [html.light_&]:text-rose-600">
            {genError}
          </p>
        )}
      </div>

      <div className="space-y-6">
        {subjects.map((subject) => (
          <div key={subject.id} className="glass-panel rounded-xl p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-5 w-5 text-cyan-300" />
                  <h2 className="text-xl font-semibold text-white">
                    {subject.name}
                  </h2>
                </div>
                <p className="mt-1 text-sm text-slate-400">
                  {subject.description}
                </p>
              </div>
              <Link
                href={`/assessment?subject=${subject.id}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
              >
                Diagnose Subject
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {subject.topics.map((topic) => {
                const band = getMasteryBand(topic.proficiency);
                return (
                  <Tilt3DCard key={topic.id} intensity={7}>
                    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-950/65 p-5 transition hover:border-cyan-400/35">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {topic.difficulty}
                          </span>
                          <span
                            className={`font-mono text-[11px] ${
                              band === "not_assessed"
                                ? "text-slate-500"
                                : band === "Mastered"
                                  ? "text-emerald-300"
                                  : "text-cyan-300"
                            }`}
                          >
                            {topic.proficiency === null
                              ? "Not Assessed"
                              : `${topic.proficiency}% · ${band}`}
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-semibold text-white">
                          {topic.name}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {topic.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center gap-2 pt-2">
                        <Link
                          href={`/mindtrace?topic=${topic.id}`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25"
                        >
                          <BrainCircuit className="h-3.5 w-3.5" />
                          MINDTRACE
                        </Link>
                        <Link
                          href="/tutor"
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-300 hover:border-indigo-400/40"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                          Tutor
                        </Link>
                      </div>
                    </div>
                  </Tilt3DCard>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
