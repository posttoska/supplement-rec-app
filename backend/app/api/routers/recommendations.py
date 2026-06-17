"""GET /v1/recommendations/{id} — the auth-gated endpoint.

Auth flow (PRD §11 + frontend's auth-gate UX):
  • Authed → 200 with full payload (PRD §14.4 shape)
  • Unauthed → 401 with `{error: {code:"AUTH_REQUIRED", message}, results_preview: {primary_goal, eligible_products_count}}`
    The preview lets the gate page show "you have results waiting".
"""

from datetime import datetime, timezone
from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse

from app.api.deps.auth import current_user, optional_current_user
from app.api.schemas.recommendation import (
    ExclusionReasonCountOut,
    FilteredForSafetyOut,
    RankedProductOut,
    RecommendationHistoryItem,
    RecommendationHistoryResponse,
    RecommendationResponse,
    UserProfileOut,
    _Metadata,
    _Priorities,
)
from app.auth.models import AuthUser
from app.db.queries.recommendations import (
    associate_session_owner_via_recommendation,
    fetch_recommendation_full,
    fetch_recommendation_preview,
    fetch_recommendations_by_user,
)
from app.db.session import get_conn

router = APIRouter(prefix="/v1/recommendations", tags=["recommendation"])


@router.get("", response_model=RecommendationHistoryResponse)
async def list_my_recommendations(
    user: Annotated[AuthUser, Depends(current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> RecommendationHistoryResponse:
    rows = await fetch_recommendations_by_user(conn, user.user_id)
    items = [
        RecommendationHistoryItem(
            recommendation_id=r["recommendation_id"],
            session_id=r["session_id"],
            dataset_version=str(r["dataset_version"]),
            eligible_products_count=r["eligible_products_count"],
            excluded_products_count=r["excluded_products_count"],
            primary_goal=r["primary_goal"],
            persona_type=r["persona_type"],
            age_band=r["age_band"],
            created_at=(
                r["created_at"].astimezone(timezone.utc).isoformat()
                if isinstance(r["created_at"], datetime)
                else str(r["created_at"])
            ),
        )
        for r in rows
    ]
    return RecommendationHistoryResponse(items=items)


@router.get("/{recommendation_id}")
async def get_recommendation(
    recommendation_id: str,
    user: Annotated[AuthUser | None, Depends(optional_current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
):
    if user is None:
        # Gated path — load only the preview fields, never the full ranked list
        preview = await fetch_recommendation_preview(conn, recommendation_id)
        if preview is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "We couldn't find that recommendation."},
            )
        return JSONResponse(
            status_code=status.HTTP_401_UNAUTHORIZED,
            content={
                "error": {"code": "AUTH_REQUIRED", "message": "Please log in to view your full results."},
                "results_preview": {
                    "primary_goal": preview["primary_goal"],
                    "eligible_products_count": preview["eligible_products_count"],
                },
            },
        )

    full = await fetch_recommendation_full(conn, recommendation_id)
    if full is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "We couldn't find that recommendation."},
        )

    # Backfill association: if the underlying session is anonymous, link it to
    # this authed user so future GET /v1/recommendations history calls find it.
    await associate_session_owner_via_recommendation(
        conn, recommendation_id, user.user_id
    )

    # Convert the joined-read shape into the locked API response shape.
    ranked = [
        RankedProductOut(
            product_id=p.product_id,
            product_name=p.product_name,
            product_trust_score=p.product_trust_score if p.product_trust_score is not None else 0,
            final_rank_score=p.final_rank_score,
            fit_for_primary_goal=p.fit_for_primary_goal,
            fit_reasons=p.fit_reasons,
            safety_summary=p.safety_summary,
            evidence_summary=p.evidence_summary,
            value_summary=p.value_summary,
            tradeoffs=p.tradeoffs,
        )
        for p in full.ranked_products
    ]

    priorities = full.user_profile.priorities
    return RecommendationResponse(
        recommendation_id=full.recommendation_id,
        user_profile=UserProfileOut(
            persona_type=full.user_profile.persona_type,    # type: ignore[arg-type]
            age_band=full.user_profile.age_band,            # type: ignore[arg-type]
            primary_goal=full.user_profile.primary_goal,    # type: ignore[arg-type]
            secondary_goals=full.user_profile.secondary_goals,   # type: ignore[arg-type]
            pregnant_or_nursing=bool(full.user_profile.pregnant_or_nursing),
            medication_classes=full.user_profile.medication_classes,   # type: ignore[arg-type]
            dietary_preferences=full.user_profile.dietary_preferences, # type: ignore[arg-type]
            priorities=_Priorities(
                safety=priorities.get("safety") or 3,
                evidence=priorities.get("evidence") or 3,
                value=priorities.get("value") or 3,
                brand=priorities.get("brand") or 3,
            ),
        ),
        ranked_products=ranked,
        filtered_for_safety=FilteredForSafetyOut(
            excluded_products_count=full.filtered_for_safety.excluded_products_count,
            top_reasons=[
                ExclusionReasonCountOut(reason=r["reason"], count=r["count"])
                for r in full.filtered_for_safety.top_reasons
            ],
        ),
        metadata=_Metadata(
            generated_at=str(full.metadata.get("generated_at") or ""),
            dataset_version=str(full.metadata.get("dataset_version") or ""),
        ),
    )
