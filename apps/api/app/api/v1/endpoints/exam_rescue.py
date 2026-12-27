import logging
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.ai.gemini_adapter import AIProviderError, GeminiAdapter
from app.ai.prompts.exam_rescue_prompts import build_exam_rescue_prompt
from app.core.errors import AppError
from app.core.rate_limit import check_ai_rate_limit
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.models import (
    AssessmentAttempt,
    ExamRescuePlan,
    ExamRescueTask,
    ExamRescueTopic,
    MindtraceSession,
    Misconception,
    Profile,
    Subject,
    Topic,
    TopicMastery,
)
from app.schemas.gapguru import (
    ExamRescueAiGuidance,
    ExamRescueCreateRequest,
    ExamRescueTaskUpdateRequest,
)
from app.services.exam_rescue_engine import (
    PrioritizedTopic,
    TopicEvidence,
    build_deterministic_sprint,
    build_priority_map,
    compute_readiness_index,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/exam-rescue", tags=["exam-rescue"])
gemini = GeminiAdapter()


def _gather_subject_evidence(db: Session, student_id: str, subject_id: str) -> list[TopicEvidence]:
    topics = db.query(Topic).filter(Topic.subject_id == subject_id).order_by(Topic.id).all()
    if not topics:
        raise HTTPException(status_code=404, detail="Subject not found or has no topics")

    masteries = {
        m.topic_id: m
        for m in db.query(TopicMastery).filter(TopicMastery.student_id == student_id).all()
    }
    misconceptions = {
        m.topic_id: m
        for m in db.query(Misconception)
        .filter(Misconception.student_id == student_id, Misconception.subject_id == subject_id)
        .all()
    }

    # Latest diagnostic attempt per topic (prevents double-counting repeated attempts)
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.student_id == student_id)
        .order_by(AssessmentAttempt.completed_at.desc())
        .all()
    )
    latest_diag_by_topic: dict[str, bool] = {}
    for att in attempts:
        for res in att.topic_results or []:
            tid = res.get("topic_id")
            if tid and tid not in latest_diag_by_topic and "is_correct" in res:
                latest_diag_by_topic[tid] = bool(res["is_correct"])

    # Latest MINDTRACE session per topic
    mt_sessions = (
        db.query(MindtraceSession)
        .filter(MindtraceSession.student_id == student_id, MindtraceSession.subject_id == subject_id)
        .order_by(MindtraceSession.updated_at.desc())
        .all()
    )
    latest_mt_by_topic: dict[str, MindtraceSession] = {}
    for s in mt_sessions:
        if s.topic_id not in latest_mt_by_topic:
            latest_mt_by_topic[s.topic_id] = s

    evidences: list[TopicEvidence] = []
    for t in topics:
        tm = masteries.get(t.id)
        misc = misconceptions.get(t.id)
        mt = latest_mt_by_topic.get(t.id)
        evidences.append(
            TopicEvidence(
                topic_id=t.id,
                topic_name=t.name,
                difficulty=t.difficulty,
                proficiency=tm.proficiency if tm else None,
                target=tm.target if tm else 80,
                latest_diagnostic_correct=latest_diag_by_topic.get(t.id),
                misconception_status=misc.status if misc else None,
                misconception_title=misc.title if misc else None,
                mindtrace_outcome=mt.outcome if mt else None,
                mindtrace_transfer_correct=mt.transfer_correct if mt else None,
            )
        )
    return evidences


def _fallback_summary(subject_name: str, prioritized: list[PrioritizedTopic], days_remaining: int) -> str:
    critical = [p.topic_name for p in prioritized if p.classification == "Critical Gap"]
    unassessed = [p.topic_name for p in prioritized if p.classification == "Not Assessed"]
    if critical:
        return (
            f"Your {days_remaining}-day {subject_name} rescue sprint focuses first on "
            f"{', '.join(critical[:2])} where recorded misconceptions or low proficiency need MINDTRACE remediation."
        )
    if unassessed:
        return (
            f"Your {days_remaining}-day {subject_name} sprint starts by diagnosing "
            f"{', '.join(unassessed[:2])} so every priority is backed by real evidence."
        )
    return (
        f"Your {days_remaining}-day {subject_name} sprint reinforces your assessed topics "
        "and keeps your verified concepts sharp for exam day."
    )


def _serialize_plan(db: Session, plan: ExamRescuePlan) -> dict:
    subj = db.query(Subject).filter(Subject.id == plan.subject_id).first()
    topics_map = {t.id: t.name for t in db.query(Topic).filter(Topic.subject_id == plan.subject_id).all()}

    plan_topics = (
        db.query(ExamRescueTopic)
        .filter(ExamRescueTopic.plan_id == plan.id)
        .order_by(ExamRescueTopic.priority_rank.asc())
        .all()
    )
    plan_tasks = (
        db.query(ExamRescueTask)
        .filter(ExamRescueTask.plan_id == plan.id)
        .order_by(ExamRescueTask.day_number.asc(), ExamRescueTask.id.asc())
        .all()
    )

    today = datetime.now(UTC).date()
    days_remaining = max(0, (plan.exam_date - today).days)

    return {
        "id": plan.id,
        "subject_id": plan.subject_id,
        "subject_name": subj.name if subj else plan.subject_id,
        "exam_date": plan.exam_date.isoformat(),
        "days_remaining": days_remaining,
        "daily_minutes": plan.daily_minutes,
        "goal": plan.goal,
        "status": plan.status,
        "readiness_score": plan.readiness_score,
        "readiness_breakdown": plan.readiness_breakdown,
        "ai_summary": plan.ai_summary,
        "created_at": plan.created_at.isoformat() if plan.created_at else None,
        "updated_at": plan.updated_at.isoformat() if plan.updated_at else None,
        "topics": [
            {
                "id": pt.id,
                "topic_id": pt.topic_id,
                "topic_name": topics_map.get(pt.topic_id, pt.topic_id),
                "priority_rank": pt.priority_rank,
                "classification": pt.classification,
                "reason": pt.reason,
                "recommended_action": pt.recommended_action,
                "action_type": pt.action_type,
                "target_route": pt.target_route,
                "target_minutes": pt.target_minutes,
                "evidence_snapshot": pt.evidence_snapshot,
            }
            for pt in plan_topics
        ],
        "tasks": [
            {
                "id": task.id,
                "day_number": task.day_number,
                "topic_id": task.topic_id,
                "topic_name": topics_map.get(task.topic_id) if task.topic_id else None,
                "title": task.title,
                "action_type": task.action_type,
                "target_route": task.target_route,
                "duration_minutes": task.duration_minutes,
                "status": task.status,
                "completed_at": task.completed_at.isoformat() if task.completed_at else None,
            }
            for task in plan_tasks
        ],
    }


def _sync_plan_evidence(db: Session, plan: ExamRescuePlan) -> None:
    """Re-evaluate topic priorities, readiness, and pending tasks from live learning evidence."""
    evidences = _gather_subject_evidence(db, plan.student_id, plan.subject_id)
    prioritized = build_priority_map(evidences, plan.daily_minutes)
    readiness_score, readiness_breakdown = compute_readiness_index(evidences)

    plan.readiness_score = readiness_score
    plan.readiness_breakdown = readiness_breakdown

    existing_topics = {
        pt.topic_id: pt
        for pt in db.query(ExamRescueTopic).filter(ExamRescueTopic.plan_id == plan.id).all()
    }
    prioritized_by_tid = {p.topic_id: p for p in prioritized}

    for p in prioritized:
        pt = existing_topics.get(p.topic_id)
        if pt:
            pt.priority_rank = p.priority_rank
            pt.classification = p.classification
            pt.reason = p.reason
            pt.recommended_action = p.recommended_action
            pt.action_type = p.action_type
            pt.target_route = p.target_route
            pt.target_minutes = p.target_minutes
            pt.evidence_snapshot = p.evidence_snapshot
        else:
            db.add(
                ExamRescueTopic(
                    plan_id=plan.id,
                    topic_id=p.topic_id,
                    priority_rank=p.priority_rank,
                    classification=p.classification,
                    reason=p.reason,
                    recommended_action=p.recommended_action,
                    action_type=p.action_type,
                    target_route=p.target_route,
                    target_minutes=p.target_minutes,
                    evidence_snapshot=p.evidence_snapshot,
                )
            )

    # Adapt pending tasks' recommended actions without touching completed tasks
    pending_tasks = (
        db.query(ExamRescueTask)
        .filter(ExamRescueTask.plan_id == plan.id, ExamRescueTask.status == "pending")
        .all()
    )
    for task in pending_tasks:
        if task.topic_id and task.topic_id in prioritized_by_tid:
            p = prioritized_by_tid[task.topic_id]
            task.title = f"{p.topic_name}: {p.recommended_action}"
            task.action_type = p.action_type
            task.target_route = p.target_route

    db.commit()
    db.refresh(plan)


@router.post("/plans")
def create_exam_rescue_plan(
    payload: ExamRescueCreateRequest,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
    _: None = Depends(check_ai_rate_limit),
):
    today = datetime.now(UTC).date()
    if payload.exam_date < today:
        raise AppError(
            code="INVALID_EXAM_DATE",
            message="Examination date cannot be in the past.",
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )

    subj = db.query(Subject).filter(Subject.id == payload.subject_id, Subject.active == True).first()
    if not subj:
        raise HTTPException(status_code=404, detail="Subject not found")

    days_remaining = max(1, (payload.exam_date - today).days)
    evidences = _gather_subject_evidence(db, user.id, payload.subject_id)
    prioritized = build_priority_map(evidences, payload.daily_minutes)
    readiness_score, readiness_breakdown = compute_readiness_index(evidences)
    sprint_specs = build_deterministic_sprint(prioritized, days_remaining, payload.daily_minutes)

    # Optional single-shot Gemini coaching enrichment with strict deterministic fallback
    ai_summary = _fallback_summary(subj.name, prioritized, days_remaining)
    tip_map: dict[str, str] = {}
    try:
        prompt = build_exam_rescue_prompt(
            subject_name=subj.name,
            days_remaining=days_remaining,
            daily_minutes=payload.daily_minutes,
            goal=payload.goal,
            prioritized_topics=[
                {
                    "topic_id": p.topic_id,
                    "topic_name": p.topic_name,
                    "classification": p.classification,
                    "reason": p.reason,
                }
                for p in prioritized
            ],
            language=user.preferred_language,
        )
        guidance = gemini.generate_structured(prompt, ExamRescueAiGuidance)
        if guidance.sprint_summary.strip():
            ai_summary = guidance.sprint_summary.strip()
        tip_map = {t.topic_id: t.coaching_tip.strip() for t in guidance.topic_tips if t.coaching_tip.strip()}
    except AIProviderError as exc:
        # Free-tier & offline resilience: deterministic fallback already populated
        logger.warning("Exam Rescue Gemini enrichment skipped (%s): %s", exc.code, exc.message)

    plan = ExamRescuePlan(
        student_id=user.id,
        subject_id=payload.subject_id,
        exam_date=payload.exam_date,
        daily_minutes=payload.daily_minutes,
        goal=payload.goal.strip() if payload.goal else None,
        status="active",
        readiness_score=readiness_score,
        readiness_breakdown=readiness_breakdown,
        ai_summary=ai_summary,
    )
    db.add(plan)
    db.flush()

    for p in prioritized:
        reason = p.reason
        if p.topic_id in tip_map:
            reason = f"{p.reason} Tip: {tip_map[p.topic_id]}"
        db.add(
            ExamRescueTopic(
                plan_id=plan.id,
                topic_id=p.topic_id,
                priority_rank=p.priority_rank,
                classification=p.classification,
                reason=reason,
                recommended_action=p.recommended_action,
                action_type=p.action_type,
                target_route=p.target_route,
                target_minutes=p.target_minutes,
                evidence_snapshot=p.evidence_snapshot,
            )
        )

    for spec in sprint_specs:
        db.add(
            ExamRescueTask(
                plan_id=plan.id,
                day_number=spec.day_number,
                topic_id=spec.topic_id,
                title=spec.title,
                action_type=spec.action_type,
                target_route=spec.target_route,
                duration_minutes=spec.duration_minutes,
                status="pending",
            )
        )

    db.commit()
    db.refresh(plan)
    return {"plan": _serialize_plan(db, plan)}


@router.get("/plans")
def list_exam_rescue_plans(
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plans = (
        db.query(ExamRescuePlan)
        .filter(ExamRescuePlan.student_id == user.id)
        .order_by(ExamRescuePlan.updated_at.desc())
        .all()
    )
    subjects = {s.id: s.name for s in db.query(Subject).all()}
    today = datetime.now(UTC).date()
    return {
        "plans": [
            {
                "id": p.id,
                "subject_id": p.subject_id,
                "subject_name": subjects.get(p.subject_id, p.subject_id),
                "exam_date": p.exam_date.isoformat(),
                "days_remaining": max(0, (p.exam_date - today).days),
                "daily_minutes": p.daily_minutes,
                "goal": p.goal,
                "status": p.status,
                "readiness_score": p.readiness_score,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in plans
        ]
    }


@router.get("/plans/{plan_id}")
def get_exam_rescue_plan(
    plan_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(ExamRescuePlan)
        .filter(ExamRescuePlan.id == plan_id, ExamRescuePlan.student_id == user.id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Exam rescue plan not found")
    _sync_plan_evidence(db, plan)
    return {"plan": _serialize_plan(db, plan)}


@router.post("/plans/{plan_id}/refresh")
def refresh_exam_rescue_plan(
    plan_id: str,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(ExamRescuePlan)
        .filter(ExamRescuePlan.id == plan_id, ExamRescuePlan.student_id == user.id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Exam rescue plan not found")
    _sync_plan_evidence(db, plan)
    return {"plan": _serialize_plan(db, plan)}


@router.patch("/plans/{plan_id}/tasks/{task_id}")
def update_exam_rescue_task(
    plan_id: str,
    task_id: str,
    payload: ExamRescueTaskUpdateRequest,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(ExamRescuePlan)
        .filter(ExamRescuePlan.id == plan_id, ExamRescuePlan.student_id == user.id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Exam rescue plan not found")

    task = (
        db.query(ExamRescueTask)
        .filter(ExamRescueTask.id == task_id, ExamRescueTask.plan_id == plan.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Sprint task not found")

    task.status = payload.status
    task.completed_at = datetime.now(UTC) if payload.status == "completed" else None
    db.commit()
    db.refresh(task)
    return {
        "task": {
            "id": task.id,
            "status": task.status,
            "completed_at": task.completed_at.isoformat() if task.completed_at else None,
        }
    }
