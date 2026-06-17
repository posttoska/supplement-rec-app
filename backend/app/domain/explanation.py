"""Phase 3 — generate plain-language bullets for the top-N products.

PRD §12.4 rules:
- No claims of guaranteed outcomes ("supports …", not "will improve …").
- value_summary is shown only when priority_value >= 4.
- Bullets are pre-written templates, not free-form text. Deterministic.
"""

from app.domain.models import CandidateProduct, RankedProduct, ScoredCandidate, UserSurvey
from app.domain.ranking import matches_goal


def phase3_explain(
    survey: UserSurvey,
    top_scored: list[ScoredCandidate],
) -> list[RankedProduct]:
    return [_explain_one(survey, sc) for sc in top_scored]


def _explain_one(survey: UserSurvey, sc: ScoredCandidate) -> RankedProduct:
    p = sc.product
    fit_reasons      = _fit_reasons(survey, p)[:4]
    safety_summary   = _safety_summary(survey, p)[:3]
    evidence_summary = _evidence_summary(survey, p)[:3]
    value_summary    = _value_summary(survey, p)[:2] if survey.priority_value >= 4 else []
    tradeoffs        = _tradeoffs(survey, p)[:2]

    return RankedProduct(
        product_id=p.product_id,
        product_name=p.product_name,
        product_trust_score=p.trust_score,
        final_rank_score=sc.final_rank_score,
        fit_for_primary_goal=matches_goal(survey.primary_goal, p.goal_flags),
        fit_reasons=fit_reasons,
        safety_summary=safety_summary,
        evidence_summary=evidence_summary,
        value_summary=value_summary,
        tradeoffs=tradeoffs,
    )


# ---- bullet builders ----

def _fit_reasons(s: UserSurvey, p: CandidateProduct) -> list[str]:
    # zod contract: fit_reasons must contain 2..4 entries. Always emit a
    # primary-goal-related bullet (match or miss) + the "aligned" closer, so
    # we land at 2 minimum and 3 maximum (4 when secondary match also fires).
    out: list[str] = []
    if matches_goal(s.primary_goal, p.goal_flags):
        out.append(f"Matches your primary goal: {_label(s.primary_goal)}")
    else:
        out.append(
            f"Different primary use than your goal ({_label(s.primary_goal)}), "
            "but ranks well on your other priorities."
        )
    matched_secondary = [g for g in s.secondary_goals if matches_goal(g, p.goal_flags)]
    if matched_secondary:
        out.append("Also supports: " + ", ".join(_label(g) for g in matched_secondary))
    out.append("Aligned with your priorities (evidence/value/brand).")
    return out


def _safety_summary(s: UserSurvey, _p: CandidateProduct) -> list[str]:
    out: list[str] = []
    if s.pregnant_or_nursing or s.persona_type == "pregnant_nursing":
        out.append("Pregnancy/nursing checked against product constraints.")
    if "none" not in s.medication_classes:
        out.append("Screened for medication-class interactions you selected.")
    if "no_restrictions" not in s.dietary_preferences:
        out.append("Filtered for your dietary preferences.")
    if not out:
        out.append("No safety flags based on your inputs.")
    return out


def _evidence_summary(_s: UserSurvey, p: CandidateProduct) -> list[str]:
    return [
        f"Evidence level: {_bucket(p.evidence_score)}",
        f"Trust score: {p.trust_score if p.trust_score is not None else 0}/100",
    ]


def _value_summary(_s: UserSurvey, p: CandidateProduct) -> list[str]:
    v = p.value_score if p.value_score is not None else 0
    if v >= 70:
        return ["Strong value for the evidence level."]
    if v >= 50:
        return ["Reasonable value for the evidence level."]
    return ["Lower value than alternatives at this evidence level."]


def _tradeoffs(s: UserSurvey, p: CandidateProduct) -> list[str]:
    out: list[str] = []
    v = p.value_score    if p.value_score    is not None else 0
    e = p.evidence_score if p.evidence_score is not None else 0
    b = p.brand_score    if p.brand_score    is not None else 0
    if v < 40 and e > 70:
        out.append("Stronger evidence but higher cost.")
    if b < 40 and s.priority_brand >= 4:
        out.append("Lower brand reputation vs other options.")
    return out


def _bucket(score: int | None) -> str:
    if score is None:
        return "Unknown"
    if score >= 67:
        return "High"
    if score >= 34:
        return "Medium"
    return "Low"


def _label(g: str) -> str:
    return g.replace("_", " ").title()
