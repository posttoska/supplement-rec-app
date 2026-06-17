"""Recommendation request/response — mirrors frontend/src/lib/schemas/recommendation.ts.

`dataset_version` is a STRING in the API (per the zod contract) even though the DB
stores it as int — we cast at the boundary so frontend types stay aligned.
"""

from typing import Literal

from pydantic import BaseModel, Field

from app.api.schemas.error import ErrorBody
from app.api.schemas.survey import (
    DietaryPreference,
    MedicationClass,
    PersonaType,
    PrimaryGoal,
    SecondaryGoal,
    AgeBand,
)

# ---------- Compute ----------

class ComputeRequest(BaseModel):
    include_explanations: bool = True


class ComputeRecommendationBody(BaseModel):
    recommendation_id: str
    session_id: str
    dataset_version: str
    eligible_products_count: int = Field(ge=0)
    excluded_products_count: int = Field(ge=0)
    exclusion_reason_counts: dict[str, int]
    created_at: str


class ComputeResponse(BaseModel):
    recommendation: ComputeRecommendationBody


# ---------- GET recommendation (authed full payload) ----------

class _Priorities(BaseModel):
    safety: int = Field(ge=1, le=5)
    evidence: int = Field(ge=1, le=5)
    value: int = Field(ge=1, le=5)
    brand: int = Field(ge=1, le=5)


class UserProfileOut(BaseModel):
    persona_type: PersonaType
    age_band: AgeBand
    primary_goal: PrimaryGoal
    secondary_goals: list[SecondaryGoal]
    pregnant_or_nursing: bool
    medication_classes: list[MedicationClass]
    dietary_preferences: list[DietaryPreference]
    priorities: _Priorities


class RankedProductOut(BaseModel):
    """Mirrors RankedProductSchema. `fit_reasons` and `safety_summary` /
    `evidence_summary` have min-length guarantees enforced by the engine.
    """
    product_id: int
    product_name: str
    product_trust_score: int = Field(ge=0, le=100)
    final_rank_score: float = Field(ge=0, le=1)
    fit_for_primary_goal: bool
    fit_reasons: list[str] = Field(min_length=2, max_length=4)
    safety_summary: list[str] = Field(min_length=1, max_length=3)
    evidence_summary: list[str] = Field(min_length=1, max_length=3)
    value_summary: list[str] = Field(default_factory=list, max_length=2)
    tradeoffs: list[str] = Field(default_factory=list, max_length=2)


class ExclusionReasonCountOut(BaseModel):
    reason: str
    count: int = Field(ge=0)


class FilteredForSafetyOut(BaseModel):
    excluded_products_count: int = Field(ge=0)
    top_reasons: list[ExclusionReasonCountOut]


class _Metadata(BaseModel):
    generated_at: str
    dataset_version: str


class RecommendationResponse(BaseModel):
    recommendation_id: str
    user_profile: UserProfileOut
    ranked_products: list[RankedProductOut]
    filtered_for_safety: FilteredForSafetyOut
    metadata: _Metadata


# ---------- GET recommendation (401 gated preview) ----------

class ResultsPreview(BaseModel):
    primary_goal: PrimaryGoal
    eligible_products_count: int = Field(ge=0)


class GatedAuthRequired(BaseModel):
    error: ErrorBody
    results_preview: ResultsPreview


# ---------- GET recommendations list (authed history) ----------

class RecommendationHistoryItem(BaseModel):
    recommendation_id: str
    session_id: str
    dataset_version: str
    eligible_products_count: int = Field(ge=0)
    excluded_products_count: int = Field(ge=0)
    primary_goal: PrimaryGoal | None = None
    persona_type: PersonaType | None = None
    age_band: AgeBand | None = None
    created_at: str


class RecommendationHistoryResponse(BaseModel):
    items: list[RecommendationHistoryItem]
