"""Catalog category queries — derived from `products.category_primary_flag`.
There's no `categories` table; the flag value itself is both slug and label.
"""

from typing import Any

import asyncpg


async def fetch_categories(
    conn: asyncpg.Connection, dataset_version: int
) -> list[dict[str, Any]]:
    rows = await conn.fetch(
        """
        SELECT
            p.category_primary_flag AS slug,
            p.category_primary_flag AS label,
            COUNT(*)                AS product_count,
            AVG(est.trust_score)::float AS average_trust_score
        FROM products p
        JOIN product_estimation_dl est ON est.product_id = p.product_id
            AND est.dataset_version = $1
        WHERE p.category_primary_flag IS NOT NULL
        GROUP BY p.category_primary_flag
        ORDER BY p.category_primary_flag ASC
        """,
        dataset_version,
    )
    return [dict(r) for r in rows]


async def fetch_category_summary(
    conn: asyncpg.Connection, slug: str, dataset_version: int
) -> dict[str, Any] | None:
    row = await conn.fetchrow(
        """
        SELECT
            p.category_primary_flag AS slug,
            p.category_primary_flag AS label,
            COUNT(*)                AS product_count,
            AVG(est.trust_score)::float AS average_trust_score
        FROM products p
        JOIN product_estimation_dl est ON est.product_id = p.product_id
            AND est.dataset_version = $2
        WHERE p.category_primary_flag = $1
        GROUP BY p.category_primary_flag
        """,
        slug,
        dataset_version,
    )
    return dict(row) if row else None
