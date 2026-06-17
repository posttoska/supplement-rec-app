from typing import Annotated, Literal

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.schemas.product import (
    ProductDetailOut,
    ProductListResponse,
    ProductSummaryOut,
)
from app.db.queries.products import (
    browse_products,
    fetch_latest_dataset_version,
    get_product,
)
from app.db.session import get_conn

router = APIRouter(prefix="/v1/products", tags=["catalog"])

SortKey = Literal["trust_score", "rating_score", "evidence_score", "value_score", "safety_score"]


@router.get("", response_model=ProductListResponse)
async def list_products(
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
    category: str | None = Query(default=None),
    min_score: int | None = Query(default=None, ge=0, le=100),
    sort: SortKey = Query(default="trust_score"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> ProductListResponse:
    dsv = await fetch_latest_dataset_version(conn)
    if dsv is None:
        return ProductListResponse(items=[], total=0, limit=limit, offset=offset)
    rows, total = await browse_products(
        conn, dsv, category=category, min_score=min_score, sort=sort, limit=limit, offset=offset,
    )
    items = [
        ProductSummaryOut(
            product_id=r.product_id,
            product_name=r.product_name,
            brand_id=r.brand_id,
            category_primary_flag=r.category_primary_flag,
            form_flag=r.form_flag,   # type: ignore[arg-type]
            rating_score=r.rating_score,
            safety_score=r.safety_score,
            evidence_score=r.evidence_score,
            value_score=r.value_score,
            trust_score=r.trust_score,
            price_per_serving=r.price_amount,
        )
        for r in rows
    ]
    return ProductListResponse(items=items, total=total, limit=limit, offset=offset)


@router.get("/{product_id}", response_model=ProductDetailOut)
async def get_product_route(
    product_id: int,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> ProductDetailOut:
    dsv = await fetch_latest_dataset_version(conn)
    if dsv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "Product not found."},
        )
    p = await get_product(conn, product_id, dsv)
    if p is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "Product not found."},
        )
    return ProductDetailOut(
        product_id=p.product_id,
        product_name=p.product_name,
        brand_id=p.brand_id,
        brand_name=p.brand_name,
        product_url=p.product_url,
        category_primary_flag=p.category_primary_flag,
        category_sub_flag=p.category_sub_flag,
        form_flag=p.form_flag,    # type: ignore[arg-type]
        min_age_years=p.min_age_years,
        max_age_years=p.max_age_years,
        rating_score=p.rating_score,
        safety_score=p.safety_score,
        evidence_score=p.evidence_score,
        value_score=p.value_score,
        trust_score=p.trust_score,
    )
