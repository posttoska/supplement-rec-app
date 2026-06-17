"""The 3-phase recommendation pipeline orchestrator.

Pure function — no I/O, no clock, no random. The API layer calls this with
a validated UserSurvey + list of CandidateProducts and gets back a complete
Recommendation it can persist.
"""

from app.domain.eligibility import phase1_filter
from app.domain.explanation import phase3_explain
from app.domain.models import CandidateProduct, ExclusionRecord, Recommendation, UserSurvey
from app.domain.ranking import phase2_rank


def run(
    survey: UserSurvey,
    candidates: list[CandidateProduct],
    top_n: int = 10,
) -> Recommendation:
    eligible, excluded = phase1_filter(survey, candidates)
    ranked = phase2_rank(survey, eligible)
    explained = phase3_explain(survey, ranked[:top_n])
    return Recommendation(
        eligible_products_count=len(eligible),
        excluded_products_count=len(excluded),
        excluded=excluded,
        exclusion_reason_counts=_count_reasons(excluded),
        ranked=explained,
    )


def _count_reasons(excluded: list[ExclusionRecord]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for ex in excluded:
        for r in ex.reason_codes:
            counts[r] = counts.get(r, 0) + 1
    return counts
