"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Orbit,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAppState } from "@/context/AppStateContext";
import { ApiClientError, apiClient, getStoredToken, setStoredToken } from "@/lib/api/client";
import {
  ExamRescueClassification,
  ExamRescuePlan,
  ExamRescuePlanSummary,
} from "@/types/gapguru";

const CLASSIFICATION_STYLES: Record<
  ExamRescueClassification,
  { badge: string; border: string }
> = {
  "Critical Gap": {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    border: "border-rose-500/25",
  },
  "Needs Attention": {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    border: "border-amber-500/20",
  },
  Improving: {
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    border: "border-cyan-500/20",
  },
  Strong: {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    border: "border-emerald-500/20",
  },
  "Not Assessed": {
    badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    border: "border-white/10",
  },
};

function getDefaultExamDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
}

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function ExamRescuePage() {
  const { subjects, backendOnline } = useAppState();
  const [plans, setPlans] = useState<ExamRescuePlanSummary[]>([]);
  const [activePlan, setActivePlan] = useState<ExamRescuePlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "subj-dbms");
  const [examDate, setExamDate] = useState(getDefaultExamDate);
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [goal, setGoal] = useState("");
  const [selectedDay, setSelectedDay] = useState<number>(1);

  const loadPlans = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const listRes = await apiClient.listExamRescuePlans();
      setPlans(listRes.plans);
      if (listRes.plans.length > 0) {
        const detail = await apiClient.getExamRescuePlan(listRes.plans[0].id);
        setActivePlan(detail.plan);
        setShowCreateForm(false);
      } else {
        setShowCreateForm(true);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setStoredToken(null);
        setError("Your session expired. Please sign in again to continue.");
      } else {
        setError(
          err instanceof Error ? err.message : "Could not load exam rescue plans."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleSelectPlan = async (planId: string) => {
    setError(null);
    setRefreshing(true);
    try {
      const res = await apiClient.getExamRescuePlan(planId);
      setActivePlan(res.plan);
      setSelectedDay(1);
      setShowCreateForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load plan.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (examDate < getTodayDate()) {
      setError("Examination date cannot be in the past.");
      return;
    }
    if (dailyMinutes < 15 || dailyMinutes > 480) {
      setError("Daily study availability must be between 15 and 480 minutes.");
      return;
    }

    setCreating(true);
    try {
      const res = await apiClient.createExamRescuePlan({
        subject_id: subjectId,
        exam_date: examDate,
        daily_minutes: dailyMinutes,
        goal: goal.trim() || undefined,
      });
      setActivePlan(res.plan);
      setSelectedDay(1);
      setShowCreateForm(false);
      const listRes = await apiClient.listExamRescuePlans();
      setPlans(listRes.plans);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create exam rescue plan."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRefreshOutcomes = async () => {
    if (!activePlan) return;
    setRefreshing(true);
    setError(null);
    try {
      const res = await apiClient.refreshExamRescuePlan(activePlan.id);
      setActivePlan(res.plan);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sync learning outcomes."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleTask = async (
    taskId: string,
    currentStatus: "pending" | "completed"
  ) => {
    if (!activePlan) return;
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    try {
      const res = await apiClient.updateExamRescueTask(
        activePlan.id,
        taskId,
        nextStatus
      );
      setActivePlan((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      status: res.task.status,
                      completed_at: res.task.completed_at,
                    }
                  : t
              ),
            }
          : prev
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update task status."
      );
    }
  };

  const sprintDays = useMemo(() => {
    if (!activePlan) return [];
    const days = Array.from(new Set(activePlan.tasks.map((t) => t.day_number)));
    return days.sort((a, b) => a - b);
  }, [activePlan]);

  const dayTasks = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.tasks.filter((t) => t.day_number === selectedDay);
  }, [activePlan, selectedDay]);

  const completedTaskCount = useMemo(
    () =>
      activePlan?.tasks.filter((t) => t.status === "completed").length ?? 0,
    [activePlan]
  );

  const isSignedIn = Boolean(getStoredToken());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-amber-400">
            <Flame className="h-3.5 w-3.5" /> Exam Rescue Mode
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Turn weak topics into{" "}
            <span className="font-editorial font-normal italic text-cyan-300">
              verified exam readiness
            </span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Prioritised strictly from your diagnostic evidence, topic mastery,
            and MINDTRACE misconceptions.
          </p>
        </div>

        {isSignedIn && (
          <div className="flex flex-wrap items-center gap-2">
            {activePlan && (
              <button
                type="button"
                onClick={handleRefreshOutcomes}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                Sync Outcomes
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
            >
              <Flame className="h-3.5 w-3.5" />
              {showCreateForm ? "View Active Plan" : "New Rescue Plan"}
            </button>
          </div>
        )}
      </div>

      {!isSignedIn && (
        <div className="glass-panel rounded-xl p-6">
          <h2 className="text-base font-semibold text-white">
            Sign in to launch Exam Rescue Mode
          </h2>
          <p className="mt-1.5 text-xs text-slate-400">
            Exam Rescue analyses your persisted diagnostics, topic mastery, and
            MINDTRACE sessions from the backend.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
          >
            Sign In / Register <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {!backendOnline && isSignedIn && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Backend API appears offline. Reconnect to generate or sync your Exam
          Rescue sprint.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Plan Switcher */}
      {plans.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Saved plans:</span>
          {plans.map((p) => {
            const isCurrent = activePlan?.id === p.id && !showCreateForm;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPlan(p.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isCurrent
                    ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20"
                }`}
              >
                {p.subject_name} · {p.exam_date} ({p.readiness_score}%)
              </button>
            );
          })}
        </div>
      )}

      {/* Create Form */}
      {isSignedIn && (showCreateForm || (!loading && !activePlan)) && (
        <form
          onSubmit={handleCreatePlan}
          className="glass-panel space-y-5 rounded-xl p-6"
        >
          <div>
            <h2 className="text-base font-semibold text-white">
              Configure Your Exam Rescue Sprint
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              We will analyse your existing GapGuru evidence and build a
              prioritised daily sprint without inventing mastery.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="rescue-subject"
                className="block text-xs font-medium text-slate-300"
              >
                Subject
              </label>
              <select
                id="rescue-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070a12] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rescue-date"
                className="block text-xs font-medium text-slate-300"
              >
                Examination Date
              </label>
              <input
                id="rescue-date"
                type="date"
                min={getTodayDate()}
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070a12] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rescue-minutes"
                className="block text-xs font-medium text-slate-300"
              >
                Daily Study Time (minutes)
              </label>
              <input
                id="rescue-minutes"
                type="number"
                min={15}
                max={480}
                step={5}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                required
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070a12] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rescue-goal"
              className="block text-xs font-medium text-slate-300"
            >
              Preparation Goal (optional)
            </label>
            <input
              id="rescue-goal"
              type="text"
              maxLength={400}
              placeholder="e.g. Clear SQL NULL logic and Normalization before Friday viva"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#070a12] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {creating ? "Analysing Evidence..." : "Generate Rescue Sprint"}
            </button>
          </div>
        </form>
      )}

      {/* Active Plan Workspace */}
      {isSignedIn && !showCreateForm && activePlan && (
        <div className="space-y-6">
          {/* Readiness & Summary Banner */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="glass-panel rounded-xl p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-cyan-400">
                  Evidence Readiness Index
                </span>
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight text-white">
                  {activePlan.readiness_score}%
                </span>
                <span className="text-xs text-slate-400">
                  {activePlan.readiness_breakdown.assessed_topics}/
                  {activePlan.readiness_breakdown.total_topics} topics assessed
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                  style={{ width: `${activePlan.readiness_score}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                <div>
                  Avg assessed:{" "}
                  <span className="font-mono text-slate-200">
                    {activePlan.readiness_breakdown.avg_assessed_proficiency}%
                  </span>
                </div>
                <div>
                  Penalty:{" "}
                  <span className="font-mono text-amber-300">
                    -{activePlan.readiness_breakdown.misconception_penalty} pts
                  </span>
                </div>
              </div>
            </div>

            <div className="glass-panel flex flex-col justify-between rounded-xl p-5 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-white">
                    {activePlan.subject_name} Sprint
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                      {activePlan.days_remaining}d left ({activePlan.exam_date})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                      {activePlan.daily_minutes} min/day
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      {completedTaskCount}/{activePlan.tasks.length} tasks
                    </span>
                  </div>
                </div>
                {activePlan.ai_summary && (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                    {activePlan.ai_summary}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
                <Link
                  href="/assessment"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <Activity className="h-3.5 w-3.5 text-cyan-400" />
                  Run Diagnostic
                </Link>
                <Link
                  href="/mindtrace/map"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
                >
                  <Orbit className="h-3.5 w-3.5 text-cyan-400" />
                  View 3D Star Map
                </Link>
              </div>
            </div>
          </div>

          {/* Priority Map + Daily Sprint */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Topic Priority Map */}
            <div className="glass-panel rounded-xl p-5 lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Topic Priority Map
                  </h2>
                  <p className="text-xs text-slate-400">
                    Ordered deterministically by gap & misconception evidence
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {activePlan.topics.map((topic) => {
                  const style = CLASSIFICATION_STYLES[topic.classification];
                  const prof = topic.evidence_snapshot.proficiency;
                  return (
                    <div
                      key={topic.id}
                      className={`rounded-lg border bg-white/[0.02] p-4 ${style.border}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-400">
                              #{topic.priority_rank}
                            </span>
                            <h3 className="text-sm font-semibold text-white">
                              {topic.topic_name}
                            </h3>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                            <span>
                              Proficiency:{" "}
                              <strong className="font-mono text-slate-200">
                                {prof !== null ? `${prof}%` : "Not assessed"}
                              </strong>
                            </span>
                            {topic.evidence_snapshot.misconception_status && (
                              <span>
                                · MINDTRACE:{" "}
                                <strong className="text-slate-200">
                                  {topic.evidence_snapshot.misconception_status}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style.badge}`}
                        >
                          {topic.classification}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {topic.reason}
                      </p>

                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          Suggested: ~{topic.target_minutes} min/day
                        </span>
                        <Link
                          href={topic.target_route}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                        >
                          <BrainCircuit className="h-3.5 w-3.5" />
                          {topic.recommended_action}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Personalised Daily Sprint */}
            <div className="glass-panel rounded-xl p-5 lg:col-span-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Personalised Daily Sprint
                  </h2>
                  <p className="text-xs text-slate-400">
                    Completing tasks tracks progress; mastery updates only via
                    verified assessments & MINDTRACE.
                  </p>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap gap-1.5">
                {sprintDays.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedDay === day
                        ? "bg-cyan-400 text-slate-950"
                        : "border border-white/10 bg-white/[0.03] text-slate-300 hover:border-cyan-500/40"
                    }`}
                  >
                    Day {day}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {dayTasks.map((task) => {
                  const done = task.status === "completed";
                  return (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => handleToggleTask(task.id, task.status)}
                          aria-label={`Mark ${task.title} as completed`}
                          className="mt-1 h-4 w-4 rounded border-white/20 bg-slate-900 accent-cyan-400"
                        />
                        <div>
                          <div
                            className={`text-xs font-medium ${
                              done
                                ? "text-slate-400 line-through"
                                : "text-slate-100"
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-400">
                            {task.duration_minutes} min · {task.action_type}
                          </div>
                        </div>
                      </div>

                      <Link
                        href={task.target_route}
                        className="shrink-0 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:border-cyan-400/40"
                      >
                        Open
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Transparent Readiness Calculation & Disclaimer */}
          <div className="glass-panel rounded-xl p-5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="font-semibold text-white">
                  How Your Exam Readiness Report Is Calculated
                </div>
                <p className="text-slate-400">
                  {activePlan.readiness_breakdown.formula}
                </p>
                <p className="flex items-center gap-1.5 text-amber-300/90">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {activePlan.readiness_breakdown.disclaimer}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
