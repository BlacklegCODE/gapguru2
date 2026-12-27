from datetime import UTC, date, datetime, timedelta
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.ai.gemini_adapter import AIProviderError
from app.main import app
from app.services.exam_rescue_engine import (
    TopicEvidence,
    build_deterministic_sprint,
    build_priority_map,
    compute_readiness_index,
)

client = TestClient(app)


def _register_and_auth(email: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Rescue Tester",
            "email": email,
            "password": "test-password-123",
            "education_level": "B.Tech CS",
            "preferred_language": "en",
        },
    )
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_deterministic_priority_and_unassessed_handling():
    evidences = [
        TopicEvidence("t1", "Topic 1", "Foundational", None, 80, None, None, None, None, None),
        TopicEvidence("t2", "Topic 2", "Intermediate", 38, 80, False, "detected", "Misconception A", None, None),
        TopicEvidence("t3", "Topic 3", "Advanced", 85, 80, True, "corrected", None, "corrected", True),
    ]
    prioritized = build_priority_map(evidences, daily_minutes=60)
    by_id = {p.topic_id: p for p in prioritized}

    assert by_id["t2"].classification == "Critical Gap"
    assert by_id["t1"].classification == "Not Assessed"
    assert by_id["t3"].classification == "Strong"
    assert by_id["t2"].priority_rank == 1

    score, breakdown = compute_readiness_index(evidences)
    assert breakdown["assessed_topics"] == 2
    assert breakdown["not_assessed_topics"] == 1
    assert breakdown["avg_assessed_proficiency"] == 61.5
    assert 0 <= score <= 100


def test_sprint_respects_daily_minutes():
    evidences = [
        TopicEvidence("t1", "SQL NULL", "Foundational", 38, 80, False, "detected", "NULL = NULL", None, None),
        TopicEvidence("t2", "Normalization", "Intermediate", 62, 80, None, "developing", None, "developing", True),
    ]
    prioritized = build_priority_map(evidences, daily_minutes=45)
    tasks = build_deterministic_sprint(prioritized, days_remaining=3, daily_minutes=45)
    assert len(tasks) > 0
    for day in (1, 2, 3):
        day_total = sum(t.duration_minutes for t in tasks if t.day_number == day)
        assert day_total <= 45
        assert day_total > 0


def test_exam_rescue_end_to_end_and_fallbacks():
    headers = _register_and_auth(f"rescue_{datetime.now(UTC).timestamp()}@example.com")
    future_date = (date.today() + timedelta(days=3)).isoformat()
    past_date = (date.today() - timedelta(days=1)).isoformat()

    # Past date rejected
    bad_res = client.post(
        "/api/v1/exam-rescue/plans",
        headers=headers,
        json={"subject_id": "subj-dbms", "exam_date": past_date, "daily_minutes": 60},
    )
    assert bad_res.status_code == 422

    # Create plan with Gemini unavailable -> must succeed via deterministic fallback
    with patch(
        "app.api.v1.endpoints.exam_rescue.gemini.generate_structured",
        side_effect=AIProviderError("AI_QUOTA_EXHAUSTED", "Quota hit"),
    ):
        create_res = client.post(
            "/api/v1/exam-rescue/plans",
            headers=headers,
            json={
                "subject_id": "subj-dbms",
                "exam_date": future_date,
                "daily_minutes": 60,
                "goal": "Ace DBMS finals",
            },
        )
    assert create_res.status_code == 200
    plan = create_res.json()["plan"]
    assert plan["subject_id"] == "subj-dbms"
    assert len(plan["topics"]) == 3
    assert all(t["classification"] == "Not Assessed" for t in plan["topics"])
    assert plan["readiness_score"] == 0

    # Completing a task must NOT falsely inflate readiness/mastery
    first_task = plan["tasks"][0]
    patch_res = client.patch(
        f"/api/v1/exam-rescue/plans/{plan['id']}/tasks/{first_task['id']}",
        headers=headers,
        json={"status": "completed"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["task"]["status"] == "completed"

    refresh_res = client.post(f"/api/v1/exam-rescue/plans/{plan['id']}/refresh", headers=headers)
    assert refresh_res.status_code == 200
    assert refresh_res.json()["plan"]["readiness_score"] == 0

    # Take diagnostic and verify plan adapts on refresh
    gen_res = client.post("/api/v1/assessments/generate", headers=headers, json={"subject_id": "subj-dbms"})
    assert gen_res.status_code == 200
    assessment = gen_res.json()
    answers = {q["id"]: 0 for q in assessment["questions"]}
    sub_res = client.post(f"/api/v1/assessments/{assessment['assessment_id']}/submit", headers=headers, json={"answers": answers})
    assert sub_res.status_code == 200

    adapted_res = client.get(f"/api/v1/exam-rescue/plans/{plan['id']}", headers=headers)
    assert adapted_res.status_code == 200
    adapted = adapted_res.json()["plan"]
    assert adapted["readiness_score"] > 0
    assert any(t["classification"] != "Not Assessed" for t in adapted["topics"])
    assert any(t["target_route"].startswith("/mindtrace?topic=") for t in adapted["topics"])

    # Tenant isolation check
    other_headers = _register_and_auth(f"other_{datetime.now(UTC).timestamp()}@example.com")
    iso_res = client.get(f"/api/v1/exam-rescue/plans/{plan['id']}", headers=other_headers)
    assert iso_res.status_code == 404
