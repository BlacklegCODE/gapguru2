"""add_exam_rescue_tables

Revision ID: c8d1a2e4f501
Revises: b9f4df04e27f
Create Date: 2026-12-27 13:15:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "c8d1a2e4f501"
down_revision: Union[str, None] = "b9f4df04e27f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "exam_rescue_plans",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("student_id", sa.String(length=36), nullable=False),
        sa.Column("subject_id", sa.String(length=64), nullable=False),
        sa.Column("exam_date", sa.Date(), nullable=False),
        sa.Column("daily_minutes", sa.Integer(), nullable=False),
        sa.Column("goal", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("readiness_score", sa.Integer(), nullable=False),
        sa.Column("readiness_breakdown", sa.JSON(), nullable=False),
        sa.Column("ai_summary", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["student_id"], ["profiles.id"]),
        sa.ForeignKeyConstraint(["subject_id"], ["subjects.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_exam_rescue_plans_student_id"), "exam_rescue_plans", ["student_id"], unique=False)
    op.create_index(op.f("ix_exam_rescue_plans_subject_id"), "exam_rescue_plans", ["subject_id"], unique=False)

    op.create_table(
        "exam_rescue_topics",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("plan_id", sa.String(length=36), nullable=False),
        sa.Column("topic_id", sa.String(length=64), nullable=False),
        sa.Column("priority_rank", sa.Integer(), nullable=False),
        sa.Column("classification", sa.String(length=32), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("recommended_action", sa.String(length=200), nullable=False),
        sa.Column("action_type", sa.String(length=32), nullable=False),
        sa.Column("target_route", sa.String(length=200), nullable=False),
        sa.Column("target_minutes", sa.Integer(), nullable=False),
        sa.Column("evidence_snapshot", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(["plan_id"], ["exam_rescue_plans.id"]),
        sa.ForeignKeyConstraint(["topic_id"], ["topics.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("plan_id", "topic_id", name="uq_plan_topic"),
    )
    op.create_index(op.f("ix_exam_rescue_topics_plan_id"), "exam_rescue_topics", ["plan_id"], unique=False)
    op.create_index(op.f("ix_exam_rescue_topics_topic_id"), "exam_rescue_topics", ["topic_id"], unique=False)

    op.create_table(
        "exam_rescue_tasks",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("plan_id", sa.String(length=36), nullable=False),
        sa.Column("day_number", sa.Integer(), nullable=False),
        sa.Column("topic_id", sa.String(length=64), nullable=True),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("action_type", sa.String(length=32), nullable=False),
        sa.Column("target_route", sa.String(length=200), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["plan_id"], ["exam_rescue_plans.id"]),
        sa.ForeignKeyConstraint(["topic_id"], ["topics.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_exam_rescue_tasks_plan_id"), "exam_rescue_tasks", ["plan_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_exam_rescue_tasks_plan_id"), table_name="exam_rescue_tasks")
    op.drop_table("exam_rescue_tasks")
    op.drop_index(op.f("ix_exam_rescue_topics_topic_id"), table_name="exam_rescue_topics")
    op.drop_index(op.f("ix_exam_rescue_topics_plan_id"), table_name="exam_rescue_topics")
    op.drop_table("exam_rescue_topics")
    op.drop_index(op.f("ix_exam_rescue_plans_subject_id"), table_name="exam_rescue_plans")
    op.drop_index(op.f("ix_exam_rescue_plans_student_id"), table_name="exam_rescue_plans")
    op.drop_table("exam_rescue_plans")
