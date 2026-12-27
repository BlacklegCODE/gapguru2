from dataclasses import dataclass
from typing import Literal

TopicClassification = Literal[
    "Critical Gap",
    "Needs Attention",
    "Improving",
    "Strong",
    "Not Assessed",
]

TARGET_PROFICIENCY = 80
CRITICAL_PROFICIENCY_THRESHOLD = 50
MAX_SPRINT_DAYS = 14
MIN_DAILY_MINUTES = 15
MAX_DAILY_MINUTES = 480

UNRESOLVED_MISCONCEPTION_PENALTY = 10
DEVELOPING_MISCONCEPTION_PENALTY = 4

READINESS_DISCLAIMER = (
    "This readiness index reflects your recorded diagnostic and MINDTRACE learning evidence "
    "in GapGuru. It is not a prediction or guarantee of your actual examination score."
)

READINESS_FORMULA_SUMMARY = (
    "Weighted average proficiency across assessed topics scaled by evidence coverage "
    "(0.5 + 0.5 * assessed/total), minus 10 pts per unresolved/detected misconception "
    "and 4 pts per developing misconception (clamped 0-100)."
)


@dataclass
class TopicEvidence:
    topic_id: str
    topic_name: str
    difficulty: str
    proficiency: int | None
    target: int
    latest_diagnostic_correct: bool | None
    misconception_status: str | None
    misconception_title: str | None
    mindtrace_outcome: str | None
    mindtrace_transfer_correct: bool | None


@dataclass
class PrioritizedTopic:
    topic_id: str
    topic_name: str
    priority_rank: int
    priority_score: float
    classification: TopicClassification
    reason: str
    recommended_action: str
    action_type: str
    target_route: str
    target_minutes: int
    evidence_snapshot: dict


@dataclass
class SprintTaskSpec:
    day_number: int
    topic_id: str | None
    title: str
    action_type: str
    target_route: str
    duration_minutes: int


def classify_and_score_topic(ev: TopicEvidence) -> tuple[TopicClassification, float, str, str, str, str]:
    """Deterministically classify a topic and compute its priority score (higher = more urgent)."""
    prof = ev.proficiency
    target = ev.target or TARGET_PROFICIENCY
    misc_status = ev.misconception_status
    mt_outcome = ev.mindtrace_outcome

    has_active_misconception = misc_status in ("detected", "unresolved")
    is_developing = misc_status == "developing" or mt_outcome == "developing"

    # 1. Critical Gap: unresolved/detected misconception or proficiency < 50
    if has_active_misconception or (prof is not None and prof < CRITICAL_PROFICIENCY_THRESHOLD):
        score = 100.0 + (target - (prof if prof is not None else 40))
        if has_active_misconception:
            score += 25.0
        reasons = []
        if ev.latest_diagnostic_correct is False:
            reasons.append("your latest diagnostic answer on this topic was incorrect")
        elif prof is not None and prof < CRITICAL_PROFICIENCY_THRESHOLD:
            reasons.append(f"current proficiency is {prof}% (below {CRITICAL_PROFICIENCY_THRESHOLD}%)")
        if has_active_misconception:
            title_part = f" ('{ev.misconception_title}')" if ev.misconception_title else ""
            reasons.append(f"an active {misc_status} misconception{title_part} remains in MINDTRACE")
        if ev.mindtrace_transfer_correct is False:
            reasons.append("the last MINDTRACE transfer check was not passed")
        reason = "Prioritized because " + " and ".join(reasons or ["recorded evidence shows a critical gap"]) + "."
        return (
            "Critical Gap",
            score,
            reason,
            "Start MINDTRACE Remediation",
            "mindtrace",
            f"/mindtrace?topic={ev.topic_id}",
        )

    # 2. Improving: active developing state from MINDTRACE
    if is_developing:
        score = 65.0 + max(0, target - (prof if prof is not None else 62))
        reason = (
            f"Showing progress ({prof}% proficiency) with a developing MINDTRACE outcome; "
            "complete a follow-up transfer check to solidify mastery."
        )
        return (
            "Improving",
            score,
            reason,
            "Complete MINDTRACE Transfer Check",
            "mindtrace",
            f"/mindtrace?topic={ev.topic_id}",
        )

    # 3. Not Assessed: no proficiency and no misconception history (never treat missing as 0)
    if prof is None:
        diff_bonus = {"Foundational": 12.0, "Intermediate": 8.0, "Advanced": 5.0}.get(ev.difficulty, 8.0)
        score = 72.0 + diff_bonus
        reason = (
            "No diagnostic or MINDTRACE evidence recorded yet. "
            "Run a quick diagnostic before assuming mastery or weakness."
        )
        return (
            "Not Assessed",
            score,
            reason,
            "Take Diagnostic Assessment",
            "diagnostic",
            "/assessment",
        )

    # 4. Needs Attention: assessed below target without severe/active misconception
    if prof < target:
        gap = target - prof
        score = 55.0 + gap
        reason = (
            f"Assessed at {prof}% proficiency, which is {gap}% below the {target}% target."
        )
        return (
            "Needs Attention",
            score,
            reason,
            "Practice & Investigate in MINDTRACE",
            "mindtrace",
            f"/mindtrace?topic={ev.topic_id}",
        )

    # 5. Strong: >= target proficiency and no active/developing misconceptions
    score = 15.0
    if mt_outcome == "corrected":
        reason = f"Verified at {prof}% proficiency with a corrected MINDTRACE outcome. Keep sharp with light review."
    else:
        reason = f"Strong diagnostic evidence at {prof}% proficiency (meets {target}% target)."
    return (
        "Strong",
        score,
        reason,
        "Light Mixed Review",
        "review",
        "/tutor",
    )


def build_priority_map(evidences: list[TopicEvidence], daily_minutes: int) -> list[PrioritizedTopic]:
    """Rank topics deterministically from learning evidence."""
    scored: list[tuple[float, TopicEvidence, TopicClassification, str, str, str, str]] = []
    for ev in evidences:
        classification, score, reason, action, action_type, route = classify_and_score_topic(ev)
        scored.append((score, ev, classification, reason, action, action_type, route))

    scored.sort(key=lambda item: (-item[0], item[1].topic_name))

    weight_map = {
        "Critical Gap": 3,
        "Not Assessed": 2,
        "Needs Attention": 2,
        "Improving": 2,
        "Strong": 1,
    }
    total_weight = sum(weight_map[item[2]] for item in scored) or 1

    prioritized: list[PrioritizedTopic] = []
    for idx, (score, ev, classification, reason, action, action_type, route) in enumerate(scored, start=1):
        target_minutes = max(10, round((weight_map[classification] / total_weight) * daily_minutes))
        prioritized.append(
            PrioritizedTopic(
                topic_id=ev.topic_id,
                topic_name=ev.topic_name,
                priority_rank=idx,
                priority_score=round(score, 2),
                classification=classification,
                reason=reason,
                recommended_action=action,
                action_type=action_type,
                target_route=route,
                target_minutes=target_minutes,
                evidence_snapshot={
                    "proficiency": ev.proficiency,
                    "target": ev.target,
                    "latest_diagnostic_correct": ev.latest_diagnostic_correct,
                    "misconception_status": ev.misconception_status,
                    "mindtrace_outcome": ev.mindtrace_outcome,
                    "mindtrace_transfer_correct": ev.mindtrace_transfer_correct,
                },
            )
        )
    return prioritized


def compute_readiness_index(evidences: list[TopicEvidence]) -> tuple[int, dict]:
    """Transparent deterministic readiness calculation (0-100)."""
    total_topics = len(evidences)
    assessed = [e for e in evidences if e.proficiency is not None]
    assessed_count = len(assessed)
    not_assessed_count = total_topics - assessed_count

    avg_assessed = (
        sum(e.proficiency for e in assessed if e.proficiency is not None) / assessed_count
        if assessed_count > 0
        else 0.0
    )
    coverage_ratio = assessed_count / max(1, total_topics)

    unresolved_count = sum(1 for e in evidences if e.misconception_status in ("detected", "unresolved"))
    developing_count = sum(1 for e in evidences if e.misconception_status == "developing")
    corrected_count = sum(1 for e in evidences if e.misconception_status == "corrected")

    penalty = (
        unresolved_count * UNRESOLVED_MISCONCEPTION_PENALTY
        + developing_count * DEVELOPING_MISCONCEPTION_PENALTY
    )
    raw_score = avg_assessed * (0.5 + 0.5 * coverage_ratio) - penalty
    readiness_score = max(0, min(100, round(raw_score)))

    breakdown = {
        "readiness_score": readiness_score,
        "total_topics": total_topics,
        "assessed_topics": assessed_count,
        "not_assessed_topics": not_assessed_count,
        "coverage_percent": round(coverage_ratio * 100),
        "avg_assessed_proficiency": round(avg_assessed, 1),
        "unresolved_misconceptions": unresolved_count,
        "developing_misconceptions": developing_count,
        "corrected_misconceptions": corrected_count,
        "misconception_penalty": penalty,
        "formula": READINESS_FORMULA_SUMMARY,
        "disclaimer": READINESS_DISCLAIMER,
    }
    return readiness_score, breakdown


def build_deterministic_sprint(
    prioritized: list[PrioritizedTopic],
    days_remaining: int,
    daily_minutes: int,
) -> list[SprintTaskSpec]:
    """Generate a daily sprint strictly respecting days_remaining and daily_minutes."""
    num_days = max(1, min(MAX_SPRINT_DAYS, days_remaining))
    if not prioritized:
        return []

    tasks: list[SprintTaskSpec] = []
    block_size = 20 if daily_minutes >= 40 else max(10, daily_minutes // 2)

    # Rotate through prioritized topics, weighting urgent ones earlier
    urgent_pool = [p for p in prioritized if p.classification in ("Critical Gap", "Not Assessed", "Needs Attention", "Improving")]
    if not urgent_pool:
        urgent_pool = prioritized

    cursor = 0
    for day in range(1, num_days + 1):
        remaining = daily_minutes

        # Final day includes a mixed readiness review block
        if day == num_days and remaining >= 15:
            review_mins = min(20, max(10, remaining // 3))
            tasks.append(
                SprintTaskSpec(
                    day_number=day,
                    topic_id=None,
                    title="Mixed-topic diagnostic & final readiness check",
                    action_type="diagnostic",
                    target_route="/assessment",
                    duration_minutes=review_mins,
                )
            )
            remaining -= review_mins

        day_topics_added = 0
        while remaining >= 10 and day_topics_added < len(prioritized) + 2:
            topic = urgent_pool[cursor % len(urgent_pool)]
            cursor += 1
            dur = min(remaining, block_size)
            if remaining - dur < 10:
                dur = remaining  # absorb small remainder cleanly without exceeding daily_minutes

            tasks.append(
                SprintTaskSpec(
                    day_number=day,
                    topic_id=topic.topic_id,
                    title=f"{topic.topic_name}: {topic.recommended_action}",
                    action_type=topic.action_type,
                    target_route=topic.target_route,
                    duration_minutes=dur,
                )
            )
            remaining -= dur
            day_topics_added += 1

    return tasks
