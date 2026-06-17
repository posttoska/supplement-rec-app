"""Admin endpoints — SA1 (list users), SA2 (toggle active), SA3 (products CRUD).

Every route here goes through `current_admin`, which 403s for non-admin
authenticated users and 401s for anonymous callers.
"""

from datetime import datetime, timezone
from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps.auth import current_admin
from app.api.schemas.admin import (
    AdminProductListResponse,
    AdminProductOut,
    AdminUserListResponse,
    AdminUserOut,
    CreateProductRequest,
    DeleteOkResponse,
    SetActiveRequest,
    UpdateProductRequest,
)
from app.auth.models import AuthUser
from app.db.queries.admin import (
    ProductHasRelatedDataError,
    create_product,
    delete_product,
    list_products_admin,
    list_users,
    set_user_active,
    update_product,
)
from app.db.session import get_conn

router = APIRouter(
    prefix="/v1/admin",
    tags=["admin"],
    dependencies=[Depends(current_admin)],
)


def _iso(value: datetime | None) -> str | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.astimezone(timezone.utc).isoformat()
    return str(value)


# ---------- Users (SA1, SA2) ----------

@router.get("/users", response_model=AdminUserListResponse)
async def get_users(
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AdminUserListResponse:
    rows = await list_users(conn)
    return AdminUserListResponse(
        items=[
            AdminUserOut(
                user_id=r["user_id"],
                email=r["email"],
                created_at=_iso(r["created_at"]) or "",
                is_active=r["is_active"],
                is_admin=r["is_admin"],
                recommendations_count=r["recommendations_count"],
            )
            for r in rows
        ]
    )


@router.patch("/users/{user_id}/active", response_model=AdminUserOut)
async def patch_user_active(
    user_id: str,
    body: SetActiveRequest,
    admin: Annotated[AuthUser, Depends(current_admin)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AdminUserOut:
    # Block admins from deactivating themselves (avoid getting locked out)
    if user_id == admin.user_id and body.is_active is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "You cannot deactivate your own admin account.",
            },
        )

    row = await set_user_active(conn, user_id, body.is_active)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "User not found."},
        )
    return AdminUserOut(
        user_id=row["user_id"],
        email=row["email"],
        created_at=_iso(row["created_at"]) or "",
        is_active=row["is_active"],
        is_admin=row["is_admin"],
    )


# ---------- Products (SA3) ----------

@router.get("/products", response_model=AdminProductListResponse)
async def get_products(
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AdminProductListResponse:
    rows = await list_products_admin(conn)
    return AdminProductListResponse(
        items=[
            AdminProductOut(
                product_id=r["product_id"],
                product_name=r["product_name"],
                brand_id=r["brand_id"],
                brand_name=r["brand_name"],
                product_url=r["product_url"],
                category_primary_flag=r["category_primary_flag"],
                form_flag=r["form_flag"],  # type: ignore[arg-type]
                min_age_years=r["min_age_years"],
                max_age_years=r["max_age_years"],
                trust_score=r["trust_score"],
                rating_score=r["rating_score"],
                created_at=_iso(r["created_at"]),
            )
            for r in rows
        ]
    )


@router.post(
    "/products",
    response_model=AdminProductOut,
    status_code=status.HTTP_201_CREATED,
)
async def post_product(
    body: CreateProductRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AdminProductOut:
    if (
        body.min_age_years is not None
        and body.max_age_years is not None
        and body.min_age_years > body.max_age_years
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "RANGE",
                "message": "min_age_years must be less than or equal to max_age_years.",
            },
        )

    try:
        row = await create_product(
            conn,
            product_name=body.product_name,
            brand_name=body.brand_name,
            product_url=body.product_url,
            category_primary_flag=body.category_primary_flag,
            form_flag=body.form_flag,
            min_age_years=body.min_age_years,
            max_age_years=body.max_age_years,
        )
    except asyncpg.UniqueViolationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "A product with this URL already exists.",
            },
        ) from e
    return AdminProductOut(
        product_id=row["product_id"],
        product_name=row["product_name"],
        brand_id=row["brand_id"],
        brand_name=row.get("brand_name"),
        product_url=row["product_url"],
        category_primary_flag=row["category_primary_flag"],
        form_flag=row["form_flag"],  # type: ignore[arg-type]
        min_age_years=row["min_age_years"],
        max_age_years=row["max_age_years"],
        created_at=_iso(row["created_at"]),
    )


@router.patch("/products/{product_id}", response_model=AdminProductOut)
async def patch_product(
    product_id: int,
    body: UpdateProductRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AdminProductOut:
    if (
        body.min_age_years is not None
        and body.max_age_years is not None
        and body.min_age_years > body.max_age_years
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "RANGE",
                "message": "min_age_years must be less than or equal to max_age_years.",
            },
        )

    try:
        row = await update_product(
            conn,
            product_id,
            product_name=body.product_name,
            brand_name=body.brand_name,
            product_url=body.product_url,
            category_primary_flag=body.category_primary_flag,
            form_flag=body.form_flag,
            min_age_years=body.min_age_years,
            max_age_years=body.max_age_years,
        )
    except asyncpg.UniqueViolationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "A product with this URL already exists.",
            },
        ) from e
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "Product not found."},
        )
    return AdminProductOut(
        product_id=row["product_id"],
        product_name=row["product_name"],
        brand_id=row["brand_id"],
        brand_name=row.get("brand_name"),
        product_url=row["product_url"],
        category_primary_flag=row["category_primary_flag"],
        form_flag=row["form_flag"],  # type: ignore[arg-type]
        min_age_years=row["min_age_years"],
        max_age_years=row["max_age_years"],
        created_at=_iso(row["created_at"]),
    )


@router.delete("/products/{product_id}", response_model=DeleteOkResponse)
async def delete_product_route(
    product_id: int,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> DeleteOkResponse:
    try:
        removed = await delete_product(conn, product_id)
    except ProductHasRelatedDataError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": (
                    "Cannot delete: this product has related data (ratings, "
                    "ingredients, reviews, etc). Remove the related rows first."
                ),
            },
        ) from e
    if not removed:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RECOMMENDATION_NOT_FOUND", "message": "Product not found."},
        )
    return DeleteOkResponse(ok=True)
