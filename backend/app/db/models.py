from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict

from app.domain.models import RankedProduct


class _DbRow(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="ignore")


# ---------- users ----------

class DbUser(_DbRow):
    user_id: str
    email: str
    password_hash: str
    created_at: datetime
    is_admin: bool = False
    is_active: bool = True


# ---------- survey_sessions ----------

class DbSession(_DbRow):
    session_id: str
    user_id: str | None
    step: int
    persona_type: str | None
    age_band: str | None
    guardian_confirm: bool | None
    pregnancy_status: str | None
    pregnancy_stage: str | None
    primary_goal: str | None
    secondary_goals: list[str]
    other_goal_text: str | None
    pregnant_or_nursing: bool | None
    medication_classes: list[str]
    dietary_preferences: list[str]
    priority_safety: int | None
    priority_evidence: int | None
    priority_value: int | None
    priority_brand: int | None
    entry_point: str | None
    locale: str | None
    timezone: str | None
    created_at: datetime
    updated_at: datetime


# ---------- products (catalog presentation models) ----------
# CandidateProduct lives in app.domain.models — the engine owns that shape.
# Catalog list/detail are presentation-only and stay here.

class ProductSummary(_DbRow):
    """Catalog list row — what /v1/products returns per item."""
    product_id: int
    product_name: str
    brand_id: int
    category_primary_flag: str | None
    form_flag: str | None
    trust_score: int | None
    rating_score: int | None
    safety_score: int | None
    evidence_score: int | None
    value_score: int | None
    price_amount: float | None
    price_currency: str | None


class ProductDetail(_DbRow):
    """Single-product page payload."""
    product_id: int
    product_name: str
    brand_id: int
    brand_name: str | None
    product_url: str
    category_primary_flag: str | None
    category_sub_flag: str | None
    form_flag: str | None
    min_age_years: int | None
    max_age_years: int | None
    trust_score: int | None
    rating_score: int | None
    safety_score: int | None
    evidence_score: int | None
    value_score: int | None
    brand_score: int | None
    price_amount: float | None
    price_currency: str | None
    goal_flags: list[str]
    dietary_pairs: list[str]
    population_pairs: list[str]


# ---------- recommendations ----------

class DbRecommendation(_DbRow):
    recommendation_id: str
    session_id: str
    dataset_version: int
    eligible_products_count: int
    excluded_products_count: int
    created_at: datetime


# RankedProduct lives in app.domain.models — emitted by the engine's Phase 3.


class FilteredForSafetyPayload(BaseModel):
    excluded_products_count: int
    top_reasons: list[dict[str, Any]]      # [{"reason": "DIET_DAIRY_FREE", "count": 6}]


class UserProfileEcho(BaseModel):
    persona_type: str | None
    age_band: str | None
    primary_goal: str | None
    secondary_goals: list[str]
    pregnant_or_nursing: bool | None
    medication_classes: list[str]
    dietary_preferences: list[str]
    priorities: dict[str, int | None]      # {"safety": 4, "evidence": 4, "value": 3, "brand": 2}


class RecommendationFullPayload(BaseModel):
    """Matches PRD §14.4 — what GET /v1/recommendations/{id} returns when authed."""
    recommendation_id: str
    user_profile: UserProfileEcho
    ranked_products: list[RankedProduct]
    filtered_for_safety: FilteredForSafetyPayload
    metadata: dict[str, Any]               # {"generated_at": iso, "dataset_version": int}
