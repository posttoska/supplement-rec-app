"""POST /v1/survey-sessions/{id}/compute — runs the recommendation engine."""

from datetime import datetime, timezone
from typing import Annotated, cast

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps.auth import optional_current_user
from app.api.schemas.recommendation import (
    ComputeRecommendationBody,
    ComputeRequest,
    ComputeResponse,
)
from app.auth.models import AuthUser
from app.db.ids import generate_recommendation_id
from app.db.models import DbSession
from app.db.queries.products import fetch_candidates, fetch_latest_dataset_version
from app.db.queries.recommendations import persist_recommendation
from app.db.queries.sessions import associate_session_with_user, fetch_session
from app.db.session import get_conn
from app.domain.models import UserSurvey
from app.domain.pipeline import run as run_pipeline

router = APIRouter(prefix="/v1/survey-sessions", tags=["survey"])


def _session_to_user_survey(s: DbSession) -> UserSurvey:
    """Builds the engine input from a completed session.
    Raises ValueError("REQUIRED:<field>") if any required field is missing.
    """
    required = {
        "persona_type":         s.persona_type,
        "age_band":              s.age_band,
        "primary_goal":          s.primary_goal,
        "pregnant_or_nursing":   s.pregnant_or_nursing,
        "priority_safety":       s.priority_safety,
        "priority_evidence":     s.priority_evidence,
        "priority_value":        s.priority_value,
        "priority_brand":        s.priority_brand,
    }
    for field, value in required.items():
        if value is None:
            raise ValueError(f"REQUIRED:{field}")
    if not s.medication_classes:
        raise ValueError("REQUIRED:medication_classes")
    if not s.dietary_preferences:
        raise ValueError("REQUIRED:dietary_preferences")

    return UserSurvey(
        persona_type=cast(str, s.persona_type),       # type: ignore[arg-type]
        age_band=cast(str, s.age_band),
        guardian_confirm=s.guardian_confirm,
        pregnancy_status=s.pregnancy_status,
        pregnancy_stage=s.pregnancy_stage,
        primary_goal=cast(str, s.primary_goal),
        secondary_goals=s.secondary_goals,
        other_goal_text=s.other_goal_text,
        pregnant_or_nursing=cast(bool, s.pregnant_or_nursing),
        medication_classes=s.medication_classes,
        dietary_preferences=s.dietary_preferences,
        priority_safety=cast(int, s.priority_safety),
        priority_evidence=cast(int, s.priority_evidence),
        priority_value=cast(int, s.priority_value),
        priority_brand=cast(int, s.priority_brand),
    )


@router.post("/{session_id}/compute", response_model=ComputeResponse)
async def compute(
    session_id: str,
    _body: ComputeRequest,
    user: Annotated[AuthUser | None, Depends(optional_current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> ComputeResponse:
    session = await fetch_session(conn, session_id)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SESSION_NOT_FOUND", "message": "We couldn't find that survey session."},
        )

    # Build the engine input — fails-out if session is incomplete
    try:
        survey = _session_to_user_survey(session)
    except ValueError as e:
        # "REQUIRED:<field>" → 400 with code REQUIRED, message names the field
        msg = str(e)
        field = msg.split(":", 1)[1] if ":" in msg else "<root>"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "REQUIRED", "message": f"Complete all 4 steps before computing recommendations (missing: {field})."},
        ) from e

    # Associate the session with the user if logged in
    if user is not None and session.user_id != user.user_id:
        await associate_session_with_user(conn, session_id, user.user_id)

    dataset_version = await fetch_latest_dataset_version(conn)
    if dataset_version is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "INTERNAL_ERROR", "message": "No dataset_version available."},
        )

    candidates = await fetch_candidates(conn, dataset_version)
    recommendation = run_pipeline(survey, candidates, top_n=10)

    recommendation_id = generate_recommendation_id()
    await persist_recommendation(
        conn,
        recommendation_id=recommendation_id,
        session_id=session_id,
        dataset_version=dataset_version,
        eligible_count=recommendation.eligible_products_count,
        excluded_count=recommendation.excluded_products_count,
        ranked=recommendation.ranked,
        exclusion_counts=recommendation.exclusion_reason_counts,
    )

    return ComputeResponse(
        recommendation=ComputeRecommendationBody(
            recommendation_id=recommendation_id,
            session_id=session_id,
            dataset_version=str(dataset_version),
            eligible_products_count=recommendation.eligible_products_count,
            excluded_products_count=recommendation.excluded_products_count,
            exclusion_reason_counts=recommendation.exclusion_reason_counts,
            created_at=datetime.now(timezone.utc).isoformat(),
        )
    )
