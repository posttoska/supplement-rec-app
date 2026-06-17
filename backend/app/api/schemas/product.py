"""Product catalog request/response — mirrors frontend/src/lib/schemas/product.ts."""

from typing import Literal

from pydantic import BaseModel, Field

FormatFlag = Literal["capsules", "tablets", "powder", "liquid", "gummy", "other"]


class ProductSummaryOut(BaseModel):
    product_id: int
    product_name: str
    brand_id: int
    brand_name: str | None = None
    category_primary_flag: str | None = None
    category_sub_flag: str | None = None
    form_flag: FormatFlag | None = None
    rating_score: int | None = None
    safety_score: int | None = None
    evidence_score: int | None = None
    value_score: int | None = None
    trust_score: int | None = None
    price_per_serving: float | None = None


class ProductListResponse(BaseModel):
    items: list[ProductSummaryOut]
    total: int = Field(ge=0)
    limit: int = Field(ge=1)
    offset: int = Field(ge=0)


class ProductDetailOut(BaseModel):
    product_id: int
    product_name: str
    brand_id: int
    brand_name: str | None = None
    description: str | None = None
    product_url: str | None = None
    category_primary_flag: str | None = None
    category_sub_flag: str | None = None
    form_flag: FormatFlag | None = None
    min_age_years: int | None = None
    max_age_years: int | None = None
    rating_score: int | None = None
    safety_score: int | None = None
    evidence_score: int | None = None
    value_score: int | None = None
    trust_score: int | None = None
    # Loose-typed extras — refined as the Product Detail panels are built out
    ingredients: list[dict] = Field(default_factory=list)
    evidence_items: list[dict] = Field(default_factory=list)
    certifications: list[dict] = Field(default_factory=list)
    warnings: list[dict] = Field(default_factory=list)


class CategorySummaryOut(BaseModel):
    slug: str
    label: str
    product_count: int = Field(ge=0)
    average_trust_score: float | None = None


class CategoryListResponse(BaseModel):
    items: list[CategorySummaryOut]


class CategoryWithTopResponse(BaseModel):
    category: CategorySummaryOut
    top_products: list[ProductSummaryOut]
