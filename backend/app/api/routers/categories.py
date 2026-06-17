from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.schemas.product import (
    CategoryListResponse,
    CategorySummaryOut,
    CategoryWithTopResponse,
    ProductSummaryOut,
)
from app.db.queries.categories import fetch_categories, fetch_category_summary
from app.db.queries.products import browse_products, fetch_latest_dataset_version
from app.db.session import get_conn

router = APIRouter(prefix="/v1/categories", tags=["catalog"])


@router.get("", response_model=CategoryListResponse)
async def list_categories(
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> CategoryListResponse:
    dsv = await fetch_latest_dataset_version(conn)
    if dsv is None:
        return CategoryListResponse(items=[])
    rows = await fetch_categories(conn, dsv)
    items = [
        CategorySummaryOut(
            slug=r["slug"],
            label=r["label"],
            product_count=r["product_count"],
            average_trust_score=r["average_trust_score"],
        )
        for r in rows
    ]
    return CategoryListResponse(items=items)


@router.get("/{slug}", response_model=CategoryWithTopResponse)
async def get_category(
    slug: str,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
    top_limit: int = Query(default=10, ge=1, le=20),
) -> CategoryWithTopResponse:
    dsv = await fetch_latest_dataset_version(conn)
    if dsv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "Category not found."},
        )
    summary = await fetch_category_summary(conn, slug, dsv)
    if summary is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "Category not found."},
        )
    top_rows, _ = await browse_products(
        conn, dsv, category=slug, sort="trust_score", limit=top_limit, offset=0,
    )
    return CategoryWithTopResponse(
        category=CategorySummaryOut(
            slug=summary["slug"],
            label=summary["label"],
            product_count=summary["product_count"],
            average_trust_score=summary["average_trust_score"],
        ),
        top_products=[
            ProductSummaryOut(
                product_id=r.product_id,
                product_name=r.product_name,
                brand_id=r.brand_id,
                category_primary_flag=r.category_primary_flag,
                form_flag=r.form_flag,  # type: ignore[arg-type]
                rating_score=r.rating_score,
                safety_score=r.safety_score,
                evidence_score=r.evidence_score,
                value_score=r.value_score,
                trust_score=r.trust_score,
                price_per_serving=r.price_amount,
            )
            for r in top_rows
        ],
    )
