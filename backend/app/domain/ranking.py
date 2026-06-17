"""Phase 2 — weighted ranking among eligible products.

Canonical formula (PRD §12.3 + backend_itself_plan.md §5):

    goal_fit   = 1.0 if primary in goal_flags else 0.0
               + 0.3 × (secondary goals matched)        (clamped to [0, 1])

    sum_sv     = priority_evidence + priority_value + priority_brand
    w_evidence = priority_evidence / sum_sv × 0.60
    w_value    = priority_value    / sum_sv × 0.60
    w_brand    = priority_brand    / sum_sv × 0.60
    w_goal     = 0.40                                   # fixed

    base       = w_goal × goal_fit
               + w_evidence × (evidence_score / 100)
               + w_value    × (value_score    / 100)
               + w_brand    × (brand_score    / 100)    # 0 if null
    trust01    = clamp(trust_score / 100, 0, 1)
    final      = base × (0.70 + 0.30 × trust01)         # soft trust floor
    final_rank_score = clamp(final, 0, 1)

The `safety` slider intentionally does NOT enter the ranking math (PRD §12.3).

Tiebreaker is `product_id ASC` → fully deterministic for the same
(survey, dataset_version) pair.
"""

from app.domain.enums import GOAL_ALIASES
from app.domain.models import CandidateProduct, ScoredCandidate, UserSurvey

W_GOAL_FIXED: float = 0.40
SLIDER_BUDGET: float = 0.60                    # 1 - W_GOAL_FIXED
TRUST_FLOOR: float = 0.70
TRUST_RANGE: float = 0.30                      # 1 - TRUST_FLOOR


def phase2_rank(
    survey: UserSurvey,
    eligible: list[CandidateProduct],
) -> list[ScoredCandidate]:
    if not eligible:
        return []
    weights = _slider_weights(survey)
    scored = [
        ScoredCandidate(product=p, final_rank_score=_score_one(survey, p, weights))
        for p in eligible
    ]
    scored.sort(key=lambda sc: (-sc.final_rank_score, sc.product.product_id))
    return scored


# ---- helpers ----

def matches_goal(goal: str, goal_flags: list[str]) -> bool:
    """True if `goal` (PRD key like 'immune') is present in the product's
    `goal_flags`, considering the alias map (e.g. 'immune' ↔ 'immune_support').
    """
    aliases = GOAL_ALIASES.get(goal, (goal,))
    if not aliases:
        return False
    flag_set = set(goal_flags)
    return any(alias in flag_set for alias in aliases)


def _slider_weights(s: UserSurvey) -> tuple[float, float, float, float]:
    """Returns (w_goal, w_evidence, w_value, w_brand)."""
    sum_sv = s.priority_evidence + s.priority_value + s.priority_brand
    if sum_sv <= 0:
        return (W_GOAL_FIXED, 0.0, 0.0, 0.0)
    return (
        W_GOAL_FIXED,
        SLIDER_BUDGET * s.priority_evidence / sum_sv,
        SLIDER_BUDGET * s.priority_value    / sum_sv,
        SLIDER_BUDGET * s.priority_brand    / sum_sv,
    )


def _goal_fit(survey: UserSurvey, product: CandidateProduct) -> float:
    fit = 1.0 if matches_goal(survey.primary_goal, product.goal_flags) else 0.0
    matched = sum(1 for g in survey.secondary_goals if matches_goal(g, product.goal_flags))
    fit += 0.3 * matched
    return _clamp01(fit)


def _score_one(
    survey: UserSurvey,
    p: CandidateProduct,
    weights: tuple[float, float, float, float],
) -> float:
    w_goal, w_e, w_v, w_b = weights
    evidence = _safe_norm(p.evidence_score)
    value    = _safe_norm(p.value_score)
    brand    = _safe_norm(p.brand_score)
    base = (
        w_goal * _goal_fit(survey, p)
        + w_e  * evidence
        + w_v  * value
        + w_b  * brand
    )
    trust01 = _safe_norm(p.trust_score)
    final = base * (TRUST_FLOOR + TRUST_RANGE * trust01)
    return _clamp01(final)


def _safe_norm(score_0_100: int | None) -> float:
    """0..100 → 0..1, treating None as 0 (conservative)."""
    if score_0_100 is None:
        return 0.0
    return _clamp01(score_0_100 / 100.0)


def _clamp01(x: float) -> float:
    if x < 0.0:
        return 0.0
    if x > 1.0:
        return 1.0
    return x
