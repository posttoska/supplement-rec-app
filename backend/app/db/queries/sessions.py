from typing import Any

import asyncpg

from app.db.ids import generate_session_id
from app.db.models import DbSession

_SESSION_COLUMNS = """
    session_id, user_id, step,
    persona_type, age_band, guardian_confirm, pregnancy_status, pregnancy_stage,
    primary_goal, secondary_goals, other_goal_text,
    pregnant_or_nursing, medication_classes, dietary_preferences,
    priority_safety, priority_evidence, priority_value, priority_brand,
    entry_point, locale, timezone, created_at, updated_at
"""

# Allowlist of columns that PATCH /v1/survey-sessions can touch. Hard guard
# against SQL injection — we build the SET clause dynamically by name.
ALLOWED_PATCH_COLUMNS: set[str] = {
    "persona_type", "age_band", "guardian_confirm",
    "pregnancy_status", "pregnancy_stage",
    "primary_goal", "secondary_goals", "other_goal_text",
    "pregnant_or_nursing", "medication_classes", "dietary_preferences",
    "priority_safety", "priority_evidence", "priority_value", "priority_brand",
}


async def create_session(
    conn: asyncpg.Connection,
    *,
    user_id: str | None = None,
    entry_point: str | None = None,
    locale: str | None = None,
    timezone: str | None = None,
) -> DbSession:
    session_id = generate_session_id()
    row = await conn.fetchrow(
        f"""
        INSERT INTO survey_sessions
            (session_id, user_id, step, entry_point, locale, timezone)
        VALUES ($1, $2, 1, $3, $4, $5)
        RETURNING {_SESSION_COLUMNS}
        """,
        session_id,
        user_id,
        entry_point,
        locale,
        timezone,
    )
    assert row is not None
    return DbSession(**dict(row))


async def fetch_session(conn: asyncpg.Connection, session_id: str) -> DbSession | None:
    row = await conn.fetchrow(
        f"SELECT {_SESSION_COLUMNS} FROM survey_sessions WHERE session_id = $1",
        session_id,
    )
    return DbSession(**dict(row)) if row else None


async def update_session_step(
    conn: asyncpg.Connection,
    session_id: str,
    step: int,
    patch: dict[str, Any],
) -> DbSession | None:
    """Apply the validated step's fields. `patch` keys must be in ALLOWED_PATCH_COLUMNS."""
    bad_keys = set(patch.keys()) - ALLOWED_PATCH_COLUMNS
    if bad_keys:
        raise ValueError(f"unknown session columns: {bad_keys}")

    set_parts = ["step = $2", "updated_at = now()"]
    values: list[Any] = [session_id, step]
    for i, (col, val) in enumerate(patch.items(), start=3):
        set_parts.append(f"{col} = ${i}")
        values.append(val)

    sql = f"""
        UPDATE survey_sessions
        SET {", ".join(set_parts)}
        WHERE session_id = $1
        RETURNING {_SESSION_COLUMNS}
    """
    row = await conn.fetchrow(sql, *values)
    return DbSession(**dict(row)) if row else None


async def associate_session_with_user(
    conn: asyncpg.Connection, session_id: str, user_id: str
) -> None:
    """Called after a user logs in/signs up mid-session — link the in-flight survey to them."""
    await conn.execute(
        "UPDATE survey_sessions SET user_id = $2, updated_at = now() WHERE session_id = $1",
        session_id,
        user_id,
    )
