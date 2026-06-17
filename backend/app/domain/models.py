"""Pure data shapes the engine consumes and produces. No I/O, no imports
from app.api / app.db. The DB layer constructs CandidateProduct rows; the
API layer serialises Recommendation. The engine only deals with these types.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

PersonaType = Literal["self", "child", "senior", "pregnant_nursing"]


class UserSurvey(BaseModel):
    """Final validated answers from all 4 wizard steps.
    The API layer builds this from a `DbSession` after Step 4 is submitted.
    """
    model_config = ConfigDict(extra="forbid")

    persona_type: PersonaType
    age_band: str
    guardian_confirm: bool | None = None
    pregnancy_status: str | None = None
    pregnancy_stage: str | None = None

    primary_goal: str
    secondary_goals: list[str] = Field(default_factory=list)
    other_goal_text: str | None = None

    pregnant_or_nursing: bool
    medication_classes: list[str] = Field(default_factory=list)
    dietary_preferences: list[str] = Field(default_factory=list)

    priority_safety: int = Field(ge=1, le=5)
    priority_evidence: int = Field(ge=1, le=5)
    priority_value: int = Field(ge=1, le=5)
    priority_brand: int = Field(ge=1, le=5)


class CandidateProduct(BaseModel):
    """One row produced by app.db.queries.products.fetch_candidates.
    Feeds straight into Phase 1 eligibility + Phase 2 ranking.
    """
    model_config = ConfigDict(extra="ignore")

    product_id: int
    product_name: str
    brand_id: int
    product_url: str
    category_primary_flag: str | None = None
    category_sub_flag: str | None = None
    form_flag: str | None = None
    min_age_years: int | None = None
    max_age_years: int | None = None

    rating_score: int | None = None
    safety_score: int | None = None
    evidence_score: int | None = None
    value_score: int | None = None
    trust_score: int | None = None

    goal_flags: list[str] = Field(default_factory=list)
    population_pairs: list[str] = Field(default_factory=list)
    med_interaction_flags: list[str] = Field(default_factory=list)
    dietary_pairs: list[str] = Field(default_factory=list)
    sex_restriction_pairs: list[str] = Field(default_factory=list)
    brand_score: int | None = None


class ScoredCandidate(BaseModel):
    """Phase 2 output — product + its computed rank score in [0, 1]."""
    model_config = ConfigDict(extra="forbid")

    product: CandidateProduct
    final_rank_score: float


class ExclusionRecord(BaseModel):
    """A product that failed Phase 1, plus the reasons it failed."""
    model_config = ConfigDict(extra="forbid")

    product_id: int
    reason_codes: list[str]


class RankedProduct(BaseModel):
    """Phase 3 output — fully explained, top-N. Persisted in
    recommendation_products and serialised in the API response.
    """
    model_config = ConfigDict(extra="forbid")

    product_id: int
    product_name: str
    product_trust_score: int | None
    final_rank_score: float
    fit_for_primary_goal: bool
    fit_reasons: list[str]
    safety_summary: list[str]
    evidence_summary: list[str]
    value_summary: list[str]
    tradeoffs: list[str]


class Recommendation(BaseModel):
    """Full output of pipeline.run(). The API layer persists and serialises this."""
    model_config = ConfigDict(extra="forbid")

    eligible_products_count: int
    excluded_products_count: int
    excluded: list[ExclusionRecord]
    exclusion_reason_counts: dict[str, int]
    ranked: list[RankedProduct]
