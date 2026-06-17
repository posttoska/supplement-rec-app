"""Queries for the admin panel (SA1 list users, SA2 toggle active, SA3 products CRUD).

These intentionally bypass the catalog-only product query in queries/products.py
because admins need a simple per-row view including products that may not yet
have a product_estimation_dl row (e.g. ones just added through the admin panel).
"""

from typing import Any

import asyncpg


# ---------- users (SA1, SA2) ----------

async def list_users(conn: asyncpg.Connection) -> list[dict[str, Any]]:
    rows = await conn.fetch(
        """
        SELECT
            u.user_id,
            u.email,
            u.created_at,
            u.is_active,
            u.is_admin,
            (
                SELECT COUNT(*)::int
                FROM recommendations r
                JOIN survey_sessions s ON s.session_id = r.session_id
                WHERE s.user_id = u.user_id
            ) AS recommendations_count
        FROM users u
        ORDER BY u.created_at DESC
        """
    )
    return [dict(r) for r in rows]


async def set_user_active(
    conn: asyncpg.Connection, user_id: str, is_active: bool
) -> dict[str, Any] | None:
    row = await conn.fetchrow(
        """
        UPDATE users
        SET is_active = $2
        WHERE user_id = $1
        RETURNING user_id, email, created_at, is_active, is_admin
        """,
        user_id,
        is_active,
    )
    return dict(row) if row else None


# ---------- products (SA3) ----------

async def list_products_admin(
    conn: asyncpg.Connection, limit: int = 200
) -> list[dict[str, Any]]:
    rows = await conn.fetch(
        """
        SELECT
            p.product_id,
            p.product_name,
            p.brand_id,
            b.brand_name,
            p.product_url,
            p.category_primary_flag,
            p.form_flag,
            p.min_age_years,
            p.max_age_years,
            est.trust_score,
            est.rating_score,
            p.created_at
        FROM products p
        LEFT JOIN product_brand b ON b.brand_id = p.brand_id
        LEFT JOIN product_estimation_dl est ON est.product_id = p.product_id
        ORDER BY p.created_at DESC NULLS LAST, p.product_id DESC
        LIMIT $1
        """,
        limit,
    )
    return [dict(r) for r in rows]


async def ensure_brand(conn: asyncpg.Connection, brand_name: str) -> int:
    """Look up brand_id by name. Create the brand if it does not exist."""
    row = await conn.fetchrow(
        "SELECT brand_id FROM product_brand WHERE brand_name = $1",
        brand_name,
    )
    if row is not None:
        return int(row["brand_id"])
    row = await conn.fetchrow(
        """
        INSERT INTO product_brand (brand_name)
        VALUES ($1)
        RETURNING brand_id
        """,
        brand_name,
    )
    assert row is not None
    return int(row["brand_id"])


async def create_product(
    conn: asyncpg.Connection,
    *,
    product_name: str,
    brand_name: str,
    product_url: str,
    category_primary_flag: str | None,
    form_flag: str | None,
    min_age_years: int | None,
    max_age_years: int | None,
) -> dict[str, Any]:
    async with conn.transaction():
        brand_id = await ensure_brand(conn, brand_name)
        row = await conn.fetchrow(
            """
            INSERT INTO products
                (brand_id, product_name, product_url,
                 category_primary_flag, form_flag,
                 min_age_years, max_age_years)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING product_id, product_name, brand_id,
                      product_url, category_primary_flag, form_flag,
                      min_age_years, max_age_years, created_at
            """,
            brand_id,
            product_name,
            product_url,
            category_primary_flag,
            form_flag,
            min_age_years,
            max_age_years,
        )
    assert row is not None
    out = dict(row)
    out["brand_name"] = brand_name
    return out


async def update_product(
    conn: asyncpg.Connection,
    product_id: int,
    *,
    product_name: str | None = None,
    brand_name: str | None = None,
    product_url: str | None = None,
    category_primary_flag: str | None = None,
    form_flag: str | None = None,
    min_age_years: int | None = None,
    max_age_years: int | None = None,
) -> dict[str, Any] | None:
    async with conn.transaction():
        if brand_name is not None:
            brand_id: int | None = await ensure_brand(conn, brand_name)
        else:
            brand_id = None

        set_parts: list[str] = []
        values: list[Any] = [product_id]
        idx = 2

        def add(col: str, val: Any) -> None:
            nonlocal idx
            set_parts.append(f"{col} = ${idx}")
            values.append(val)
            idx += 1

        if product_name is not None:
            add("product_name", product_name)
        if brand_id is not None:
            add("brand_id", brand_id)
        if product_url is not None:
            add("product_url", product_url)
        if category_primary_flag is not None:
            add("category_primary_flag", category_primary_flag)
        if form_flag is not None:
            add("form_flag", form_flag)
        if min_age_years is not None:
            add("min_age_years", min_age_years)
        if max_age_years is not None:
            add("max_age_years", max_age_years)

        if not set_parts:
            row = await conn.fetchrow(
                """
                SELECT p.product_id, p.product_name, p.brand_id, b.brand_name,
                       p.product_url, p.category_primary_flag, p.form_flag,
                       p.min_age_years, p.max_age_years, p.created_at
                FROM products p
                LEFT JOIN product_brand b ON b.brand_id = p.brand_id
                WHERE p.product_id = $1
                """,
                product_id,
            )
            return dict(row) if row else None

        sql = f"""
            UPDATE products
            SET {", ".join(set_parts)}
            WHERE product_id = $1
            RETURNING product_id
        """
        updated = await conn.fetchval(sql, *values)
        if updated is None:
            return None

        row = await conn.fetchrow(
            """
            SELECT p.product_id, p.product_name, p.brand_id, b.brand_name,
                   p.product_url, p.category_primary_flag, p.form_flag,
                   p.min_age_years, p.max_age_years, p.created_at
            FROM products p
            LEFT JOIN product_brand b ON b.brand_id = p.brand_id
            WHERE p.product_id = $1
            """,
            product_id,
        )
        return dict(row) if row else None


class ProductHasRelatedDataError(Exception):
    """Raised when delete_product hits a FK constraint."""


async def delete_product(conn: asyncpg.Connection, product_id: int) -> bool:
    """Delete the product. Returns True if a row was deleted, False if not found.
    Raises ProductHasRelatedDataError if FK constraints prevent deletion.
    """
    try:
        result = await conn.execute(
            "DELETE FROM products WHERE product_id = $1",
            product_id,
        )
    except asyncpg.ForeignKeyViolationError as e:
        raise ProductHasRelatedDataError(str(e)) from e
    # asyncpg returns "DELETE <n>" — parse the row count
    parts = result.split()
    n = int(parts[-1]) if parts and parts[-1].isdigit() else 0
    return n > 0
