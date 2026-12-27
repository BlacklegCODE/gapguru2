from app.ai.prompts.tutor.tutor_prompts import LANGUAGE_NAMES


def build_exam_rescue_prompt(
    subject_name: str,
    days_remaining: int,
    daily_minutes: int,
    goal: str | None,
    prioritized_topics: list[dict],
    language: str,
) -> str:
    """Build a single-shot structured prompt for Exam Rescue coaching guidance."""
    lang_label = LANGUAGE_NAMES.get(language, "English")
    goal_line = f"Student goal: {goal}" if goal else "Student goal: Maximize exam readiness."

    topic_lines = "\n".join(
        f"- {t['topic_id']} ({t['topic_name']}): {t['classification']} | {t['reason']}"
        for t in prioritized_topics
    )

    return f"""PROMPT_VERSION: exam-rescue-v1
You are GapGuru's Exam Rescue coach for college students preparing for {subject_name}.
Write in {lang_label}.
Time remaining: {days_remaining} day(s). Daily study budget: {daily_minutes} minutes.
{goal_line}

Backend-verified topic priority evidence:
{topic_lines}

Instructions:
1. Provide a concise, motivating 2-sentence `sprint_summary` grounded strictly in the topic evidence above. Do NOT invent numerical scores or claim mastery without evidence.
2. For each topic_id listed above, provide a short, concrete 1-sentence `coaching_tip` explaining how to tackle it during this sprint.
"""
