from datetime import datetime, timezone
from typing import Any

import asyncpg

from app.db.models import (
    DbRecommendation,
    FilteredForSafetyPayload,
    RecommendationFullPayload,
    UserProfileEcho,
)
from app.domain.models import RankedProduct


async def persist_recommendation(
    conn: asyncpg.Connection,
    *,
    recommendation_id: str,
    session_id: str,
    dataset_version: int,
    eligible_count: int,
    excluded_count: int,
    ranked: list[RankedProduct],
    exclusion_counts: dict[str, int],
) -> None:
    """Writes the recommendation row, its ranked products, and exclusion counts in one transaction."""
    async with conn.transaction():
        await conn.execute(
            """
            INSERT INTO recommendations
                (recommendation_id, session_id, dataset_version,
                 eligible_products_count, excluded_products_count)
            VALUES ($1, $2, $3, $4, $5)
            """,
            recommendation_id,
            session_id,
            dataset_version,
            eligible_count,
            excluded_count,
        )

        if ranked:
            await conn.executemany(
                """
                INSERT INTO recommendation_products
                    (recommendation_id, rank, product_id, final_rank_score,
                     fit_for_primary_goal, fit_reasons, safety_summary,
                     evidence_summary, value_summary, tradeoffs)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                """,
                [
                    (
                        recommendation_id,
                        rank,
                        p.product_id,
                        p.final_rank_score,
                        p.fit_for_primary_goal,
                        p.fit_reasons,
                        p.safety_summary,
                        p.evidence_summary,
                        p.value_summary,
                        p.tradeoffs,
                    )
                    for rank, p in enumerate(ranked, start=1)
                ],
            )

        if exclusion_counts:
            await conn.executemany(
                """
                INSERT INTO recommendation_exclusions (recommendation_id, reason_code, count)
                VALUES ($1, $2, $3)
                """,
                [(recommendation_id, code, cnt) for code, cnt in exclusion_counts.items()],
            )


async def fetch_recommendation_preview(
    conn: asyncpg.Connection, recommendation_id: str
) -> dict[str, Any] | None:
    """Tiny payload for the 401-gated GET /v1/recommendations/{id}.
    Returns {'primary_goal', 'eligible_products_count'} or None if not found.
    """
    row = await conn.fetchrow(
        """
        SELECT s.primary_goal, r.eligible_products_count
        FROM recommendations r
        JOIN survey_sessions s ON s.session_id = r.session_id
        WHERE r.recommendation_id = $1
        """,
        recommendation_id,
    )
    return dict(row) if row else None


async def fetch_recommendations_by_user(
    conn: asyncpg.Connection, user_id: str, limit: int = 50
) -> list[dict[str, Any]]:
    """Lists the user's past recommendations (most recent first).
    The user_id is resolved through survey_sessions.user_id.
    """
    rows = await conn.fetch(
        """
        SELECT
            r.recommendation_id,
            r.session_id,
            r.dataset_version,
            r.eligible_products_count,
            r.excluded_products_count,
            r.created_at,
            s.primary_goal,
            s.secondary_goals,
            s.persona_type,
            s.age_band
        FROM recommendations r
        JOIN survey_sessions s ON s.session_id = r.session_id
        WHERE s.user_id = $1
        ORDER BY r.created_at DESC
        LIMIT $2
        """,
        user_id,
        limit,
    )
    return [dict(r) for r in rows]


async def associate_session_owner_via_recommendation(
    conn: asyncpg.Connection, recommendation_id: str, user_id: str
) -> None:
    """Backfill: when a user views a recommendation they authed for, link the
    underlying survey session to that user. Lets future history queries find it
    even if the session was created anonymously."""
    await conn.execute(
        """
        UPDATE survey_sessions
        SET user_id = $2, updated_at = now()
        WHERE session_id = (
            SELECT session_id FROM recommendations WHERE recommendation_id = $1
        )
        AND user_id IS NULL
        """,
        recommendation_id,
        user_id,
    )


async def fetch_recommendation_row(
    conn: asyncpg.Connection, recommendation_id: str
) -> DbRecommendation | None:
    row = await conn.fetchrow(
        """
        SELECT recommendation_id, session_id, dataset_version,
               eligible_products_count, excluded_products_count, created_at
        FROM recommendations
        WHERE recommendation_id = $1
        """,
        recommendation_id,
    )
    return DbRecommendation(**dict(row)) if row else None


async def fetch_recommendation_full(
    conn: asyncpg.Connection, recommendation_id: str
) -> RecommendationFullPayload | None:
    """Joined read — produces the PRD §14.4 shape in one round trip."""
    row = await conn.fetchrow(
        """
        SELECT
            r.recommendation_id,
            r.dataset_version,
            r.eligible_products_count,
            r.excluded_products_count,
            r.created_at,
            s.persona_type,
            s.age_band,
            s.primary_goal,
            s.secondary_goals,
            s.pregnant_or_nursing,
            s.medication_classes,
            s.dietary_preferences,
            s.priority_safety,
            s.priority_evidence,
            s.priority_value,
            s.priority_brand,
            (SELECT COALESCE(jsonb_agg(
                jsonb_build_object('reason', re.reason_code, 'count', re.count)
                ORDER BY re.count DESC
             ), '[]'::jsonb)
             FROM recommendation_exclusions re
             WHERE re.recommendation_id = r.recommendation_id) AS top_reasons,
            (SELECT COALESCE(jsonb_agg(
                jsonb_build_object(
                    'product_id', rp.product_id,
                    'product_name', p.product_name,
                    'product_trust_score', est.trust_score,
                    'final_rank_score', rp.final_rank_score,
                    'fit_for_primary_goal', rp.fit_for_primary_goal,
                    'fit_reasons', rp.fit_reasons,
                    'safety_summary', rp.safety_summary,
                    'evidence_summary', rp.evidence_summary,
                    'value_summary', rp.value_summary,
                    'tradeoffs', rp.tradeoffs
                ) ORDER BY rp.rank
             ), '[]'::jsonb)
             FROM recommendation_products rp
             JOIN products p ON p.product_id = rp.product_id
             LEFT JOIN product_estimation_dl est ON est.product_id = rp.product_id
                 AND est.dataset_version = r.dataset_version
             WHERE rp.recommendation_id = r.recommendation_id) AS ranked_products
        FROM recommendations r
        JOIN survey_sessions s ON s.session_id = r.session_id
        WHERE r.recommendation_id = $1
        """,
        recommendation_id,
    )
    if row is None:
        return None

    d: dict[str, Any] = dict(row)
    ranked = [RankedProduct(**rp) for rp in (d["ranked_products"] or [])]
    return RecommendationFullPayload(
        recommendation_id=d["recommendation_id"],
        user_profile=UserProfileEcho(
            persona_type=d["persona_type"],
            age_band=d["age_band"],
            primary_goal=d["primary_goal"],
            secondary_goals=d["secondary_goals"] or [],
            pregnant_or_nursing=d["pregnant_or_nursing"],
            medication_classes=d["medication_classes"] or [],
            dietary_preferences=d["dietary_preferences"] or [],
            priorities={
                "safety": d["priority_safety"],
                "evidence": d["priority_evidence"],
                "value": d["priority_value"],
                "brand": d["priority_brand"],
            },
        ),
        ranked_products=ranked,
        filtered_for_safety=FilteredForSafetyPayload(
            excluded_products_count=d["excluded_products_count"],
            top_reasons=list(d["top_reasons"] or []),
        ),
        metadata={
            "generated_at": d["created_at"].astimezone(timezone.utc).isoformat()
                if isinstance(d["created_at"], datetime) else None,
            "dataset_version": d["dataset_version"],
            "eligible_products_count": d["eligible_products_count"],
        },
    )
