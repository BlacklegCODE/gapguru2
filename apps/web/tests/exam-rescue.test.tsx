import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import ExamRescuePage from "@/app/(student)/exam-rescue/page";
import { apiClient, setStoredToken } from "@/lib/api/client";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/context/AppStateContext", () => ({
  useAppState: () => ({
    backendOnline: true,
    subjects: [
      {
        id: "subj-dbms",
        name: "Database Management Systems",
        slug: "dbms",
        description: "DBMS",
        accent: "indigo",
        topics: [],
      },
    ],
  }),
}));

describe("ExamRescuePage", () => {
  beforeEach(() => {
    setStoredToken("test-jwt-token");
  });

  it("renders topic priority map, MINDTRACE link, and readiness disclaimer", async () => {
    vi.spyOn(apiClient, "listExamRescuePlans").mockResolvedValue({
      plans: [
        {
          id: "plan-1",
          subject_id: "subj-dbms",
          subject_name: "Database Management Systems",
          exam_date: "2026-12-30",
          days_remaining: 3,
          daily_minutes: 60,
          goal: "Ace DBMS",
          status: "active",
          readiness_score: 42,
          created_at: null,
        },
      ],
    });

    vi.spyOn(apiClient, "getExamRescuePlan").mockResolvedValue({
      plan: {
        id: "plan-1",
        subject_id: "subj-dbms",
        subject_name: "Database Management Systems",
        exam_date: "2026-12-30",
        days_remaining: 3,
        daily_minutes: 60,
        goal: "Ace DBMS",
        status: "active",
        readiness_score: 42,
        readiness_breakdown: {
          readiness_score: 42,
          total_topics: 3,
          assessed_topics: 2,
          not_assessed_topics: 1,
          coverage_percent: 67,
          avg_assessed_proficiency: 61,
          unresolved_misconceptions: 1,
          developing_misconceptions: 0,
          corrected_misconceptions: 0,
          misconception_penalty: 10,
          formula: "Weighted average proficiency across assessed topics.",
          disclaimer:
            "This readiness index reflects your recorded learning evidence and is not a prediction of your exam score.",
        },
        ai_summary: "Focus on SQL Three-Valued NULL Logic first.",
        created_at: null,
        updated_at: null,
        topics: [
          {
            id: "pt-1",
            topic_id: "topic-db-null",
            topic_name: "SQL Three-Valued NULL Logic",
            priority_rank: 1,
            classification: "Critical Gap",
            reason: "Active detected misconception in MINDTRACE.",
            recommended_action: "Start MINDTRACE Remediation",
            action_type: "mindtrace",
            target_route: "/mindtrace?topic=topic-db-null",
            target_minutes: 30,
            evidence_snapshot: {
              proficiency: 38,
              target: 80,
              latest_diagnostic_correct: false,
              misconception_status: "detected",
              mindtrace_outcome: null,
              mindtrace_transfer_correct: null,
            },
          },
        ],
        tasks: [
          {
            id: "task-1",
            day_number: 1,
            topic_id: "topic-db-null",
            topic_name: "SQL Three-Valued NULL Logic",
            title: "SQL Three-Valued NULL Logic: Start MINDTRACE Remediation",
            action_type: "mindtrace",
            target_route: "/mindtrace?topic=topic-db-null",
            duration_minutes: 30,
            status: "pending",
            completed_at: null,
          },
        ],
      },
    });

    render(<ExamRescuePage />);

    await waitFor(() => {
      expect(screen.getByText("Critical Gap")).toBeInTheDocument();
    });

    expect(screen.getByText("42%")).toBeInTheDocument();
    const mindtraceLink = screen.getByRole("link", {
      name: /Start MINDTRACE Remediation/i,
    });
    expect(mindtraceLink).toHaveAttribute(
      "href",
      "/mindtrace?topic=topic-db-null"
    );
    expect(
      screen.getByText(/not a prediction of your exam score/i)
    ).toBeInTheDocument();
  });
});
