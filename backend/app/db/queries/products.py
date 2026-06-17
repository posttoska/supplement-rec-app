from typing import Literal

import asyncpg

from app.db.models import ProductDetail, ProductSummary
from app.domain.models import CandidateProduct

SortKey = Literal["trust_score", "rating_score", "evidence_score", "value_score", "safety_score"]

# --- The candidate-fetch query --------------------------------------------------
# One round trip pulls every product that has a _dl row for `dataset_version`
# plus its flat eligibility flags + brand score. Drives both Phase 1 (eligibility)
# and Phase 2 (ranking) in the recommendation engine.
#
# Correlated subqueries (not GROUP BY) keep the row shape clean and avoid the
# need for window functions. At catalog sizes < 10k this plans cheaply.
# --------------------------------------------------------------------------------

_FETCH_CANDIDATES_SQL = """
SELECT
    p.product_id,
    p.product_name,
    p.brand_id,
    p.product_url,
    p.category_primary_flag,
    p.category_sub_flag,
    p.form_flag,
    p.min_age_years,
    p.max_age_years,
    est.rating_score,
    est.safety_score,
    est.evidence_score,
    est.value_score,
    est.trust_score,
    COALESCE(
        (SELECT array_agg(DISTINCT goal_flag)
         FROM product_goals
         WHERE product_id = p.product_id AND goal_flag IS NOT NULL),
        ARRAY[]::text[]
    ) AS goal_flags,
    COALESCE(
        (SELECT array_agg(DISTINCT population_flag || ':' || COALESCE(population_status_flag, 'restricted'))
         FROM product_population_restrictions
         WHERE product_id = p.product_id AND population_flag IS NOT NULL),
        ARRAY[]::text[]
    ) AS population_pairs,
    COALESCE(
        (SELECT array_agg(DISTINCT med_interaction_flag)
         FROM product_med_interactions
         WHERE product_id = p.product_id AND med_interaction_flag IS NOT NULL),
        ARRAY[]::text[]
    ) AS med_interaction_flags,
    COALESCE(
        (SELECT array_agg(DISTINCT dietary_flag || ':' || COALESCE(dietary_status_flag, 'allowed'))
         FROM product_dietary_flags
         WHERE product_id = p.product_id AND dietary_flag IS NOT NULL),
        ARRAY[]::text[]
    ) AS dietary_pairs,
    COALESCE(
        (SELECT array_agg(DISTINCT sex_restriction_flag || ':' || COALESCE(sex_restriction_status_flag, 'restricted'))
         FROM product_sex_restrictions
         WHERE product_id = p.product_id AND sex_restriction_flag IS NOT NULL),
        ARRAY[]::text[]
    ) AS sex_restriction_pairs,
    pb.brand_score_0_100 AS brand_score
FROM products p
JOIN product_estimation_dl est ON est.product_id = p.product_id
LEFT JOIN product_brand pb ON pb.brand_id = p.brand_id
WHERE est.dataset_version = $1
ORDER BY p.product_id ASC
"""


async def fetch_candidates(
    conn: asyncpg.Connection, dataset_version: int
) -> list[CandidateProduct]:
    rows = await conn.fetch(_FETCH_CANDIDATES_SQL, dataset_version)
    return [CandidateProduct(**dict(r)) for r in rows]


async def fetch_latest_dataset_version(conn: asyncpg.Connection) -> int | None:
    return await conn.fetchval(
        "SELECT MAX(dataset_version) FROM dataset_versions"
    )


# --- Catalog (browse + detail) ---------------------------------------------------

_SORT_KEYS: dict[str, str] = {
    "trust_score":    "est.trust_score",
    "rating_score":   "est.rating_score",
    "evidence_score": "est.evidence_score",
    "value_score":    "est.value_score",
    "safety_score":   "est.safety_score",
}


async def browse_products(
    conn: asyncpg.Connection,
    dataset_version: int,
    *,
    category: str | None = None,
    min_score: int | None = None,
    sort: SortKey = "trust_score",
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[ProductSummary], int]:
    sort_col = _SORT_KEYS.get(sort, _SORT_KEYS["trust_score"])

    rows = await conn.fetch(
        f"""
        SELECT
            p.product_id,
            p.product_name,
            p.brand_id,
            p.category_primary_flag,
            p.form_flag,
            est.trust_score,
            est.rating_score,
            est.safety_score,
            est.evidence_score,
            est.value_score,
            pp.price_amount,
            pp.currency AS price_currency,
            COUNT(*) OVER() AS _total
        FROM products p
        JOIN product_estimation_dl est ON est.product_id = p.product_id
            AND est.dataset_version = $1
        LEFT JOIN LATERAL (
            SELECT price_amount, currency
            FROM product_pricing
            WHERE product_id = p.product_id
            ORDER BY collected_at DESC NULLS LAST
            LIMIT 1
        ) pp ON true
        WHERE ($2::text IS NULL OR p.category_primary_flag = $2)
          AND ($3::int  IS NULL OR est.trust_score >= $3)
        ORDER BY {sort_col} DESC NULLS LAST, p.product_id ASC
        LIMIT $4 OFFSET $5
        """,
        dataset_version,
        category,
        min_score,
        limit,
        offset,
    )

    total = rows[0]["_total"] if rows else 0
    items = [ProductSummary(**{k: v for k, v in dict(r).items() if k != "_total"}) for r in rows]
    return items, total


async def get_product(
    conn: asyncpg.Connection, product_id: int, dataset_version: int
) -> ProductDetail | None:
    row = await conn.fetchrow(
        """
        SELECT
            p.product_id,
            p.product_name,
            p.brand_id,
            pb.brand_name,
            p.product_url,
            p.category_primary_flag,
            p.category_sub_flag,
            p.form_flag,
            p.min_age_years,
            p.max_age_years,
            est.trust_score,
            est.rating_score,
            est.safety_score,
            est.evidence_score,
            est.value_score,
            pb.brand_score_0_100 AS brand_score,
            pp.price_amount,
            pp.currency AS price_currency,
            COALESCE(
                (SELECT array_agg(DISTINCT goal_flag)
                 FROM product_goals WHERE product_id = p.product_id AND goal_flag IS NOT NULL),
                ARRAY[]::text[]
            ) AS goal_flags,
            COALESCE(
                (SELECT array_agg(DISTINCT dietary_flag || ':' || COALESCE(dietary_status_flag, 'allowed'))
                 FROM product_dietary_flags WHERE product_id = p.product_id AND dietary_flag IS NOT NULL),
                ARRAY[]::text[]
            ) AS dietary_pairs,
            COALESCE(
                (SELECT array_agg(DISTINCT population_flag || ':' || COALESCE(population_status_flag, 'restricted'))
                 FROM product_population_restrictions WHERE product_id = p.product_id AND population_flag IS NOT NULL),
                ARRAY[]::text[]
            ) AS population_pairs
        FROM products p
        JOIN product_estimation_dl est ON est.product_id = p.product_id
            AND est.dataset_version = $2
        LEFT JOIN product_brand pb ON pb.brand_id = p.brand_id
        LEFT JOIN LATERAL (
            SELECT price_amount, currency
            FROM product_pricing
            WHERE product_id = p.product_id
            ORDER BY collected_at DESC NULLS LAST
            LIMIT 1
        ) pp ON true
        WHERE p.product_id = $1
        """,
        product_id,
        dataset_version,
    )
    return ProductDetail(**dict(row)) if row else None
