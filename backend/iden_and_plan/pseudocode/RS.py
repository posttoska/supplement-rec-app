from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Literal, Tuple



# -----------------------------
@dataclass
class ProductCardData:
    product_id: int
    product_name: str

    # 
    trust_score_0_100: Optional[int] = None
    match_strength_0_100: Optional[int] = None 
    # evidence_snippets
    # evidence_level_reason
    # supplement_facts_text
    # suggested_use_text
    safety_alerts: List[str] = field(default_factory=list)
    evidence_badges: List[str] = field(default_factory=list)

    # price_amount
    # price_currency
    # servings_per_container
    # one_time_price_amount
    price_amount: Optional[float] = None
    price_currency: str = "USD"
    price_per_serving: Optional[float] = None

    # safety_score_0_100
    # evidence_score_0_100
    evidence_score_0_100: Optional[int] = None  # if you keep it
    safety_score_0_100: Optional[int] = None    # if you keep it

    # price_range_flag
    # available_flag (new flag in DB)
    # subscription_available_flag
    # certifications
    # certification_snippets
    price_range_flag: Optional[str] = None
    availability_flags: Set[str] = field(default_factory=set)
    certifications: Set[str] = field(default_factory=set)



@dataclass
class UserPriorities:
    safety_importance: int  # 1..5
    evidence_strength_preference: int  # 1..5
    price_sensitivity: int  # 1..5
    brand_reputation_weight: int  # 1..5


def priorities_to_weights(u: UserPriorities) -> Dict[str, float]:
    total = float(u.safety_importance + u.evidence_strength_preference + u.price_sensitivity + u.brand_reputation_weight)
    return {
        "w_safety": u.safety_importance / total,
        "w_evidence": u.evidence_strength_preference / total,
        "w_price": u.price_sensitivity / total,
        "w_brand": u.brand_reputation_weight / total,
    }



SortKey = Literal["trust_score", "price", "evidence_strength"]
PriceFilter = Optional[Set[str]]  # {"$", "$$"} etc.
AvailabilityFilter = Optional[Set[str]]
CertFilter = Optional[Set[str]]


@dataclass
class ResultCard:
    product_id: int
    product_name: str

    trust_score_0_100: Optional[int]
    match_strength_0_100: Optional[int]

    evidence_badges: List[str]
    safety_alerts: List[str]

    price_text: Optional[str]
    price_comparison_text: Optional[str]


@dataclass
class GuidedResultsResponse:

    priorities_summary: Dict[str, Any]


    best_matches: List[ResultCard]


    results: List[ResultCard]


    sort_applied: SortKey
    filters_applied: Dict[str, Any]



def build_priorities_summary(u: UserPriorities) -> Dict[str, Any]:
    w = priorities_to_weights(u)


    def bucket(x: int) -> str:
        if x >= 5:
            return "very_high"
        if x == 4:
            return "high"
        if x == 3:
            return "medium"
        if x == 2:
            return "low"
        return "very_low"

    return {
        "sliders_1_5": {
            "safety_importance": u.safety_importance,
            "evidence_strength_preference": u.evidence_strength_preference,
            "price_sensitivity": u.price_sensitivity,
            "brand_reputation_weight": u.brand_reputation_weight,
        },
        "weights_0_1": w,
        "interpretation": {
            "safety": bucket(u.safety_importance),
            "evidence": bucket(u.evidence_strength_preference),
            "price": bucket(u.price_sensitivity),
            "brand": bucket(u.brand_reputation_weight),
        },
        "note": "Weights influence ranking among eligible products; you can adjust sliders anytime.",
    }



def _price_sort_key(p: ProductCardData) -> float:
    if p.price_per_serving is not None:
        return p.price_per_serving
    if p.price_amount is not None:
        return p.price_amount
    return float("inf")


def apply_filters(
    products: List[ProductCardData],
    *,
    price_range: PriceFilter = None,
    availability: AvailabilityFilter = None,
    certifications: CertFilter = None,
) -> List[ProductCardData]:
    out: List[ProductCardData] = []

    for p in products:
        if price_range is not None:
            if p.price_range_flag not in price_range:
                continue

        if availability is not None:

            if not (p.availability_flags & availability):
                continue

        if certifications is not None:
            if not certifications.issubset(p.certifications):
                continue

        out.append(p)

    return out


def sort_products(products: List[ProductCardData], sort_by: SortKey) -> List[ProductCardData]:
    if sort_by == "trust_score":
        return sorted(products, key=lambda p: (p.trust_score_0_100 is None, -(p.trust_score_0_100 or 0)))
    if sort_by == "evidence_strength":
        return sorted(products, key=lambda p: (p.evidence_score_0_100 is None, -(p.evidence_score_0_100 or 0)))
    if sort_by == "price":
        return sorted(products, key=_price_sort_key)
    raise ValueError(f"Unknown sort key: {sort_by}")



def build_guided_results(
    ranked_products: List[ProductCardData],
    *,
    user_priorities: UserPriorities,
    sort_by: SortKey = "trust_score",
    filter_price_range: PriceFilter = None,
    filter_availability: AvailabilityFilter = None,
    filter_certifications: CertFilter = None,
) -> GuidedResultsResponse:
    """
    Input:
      - ranked_products: already ranked for this session (Phase 2 output),
        with match_strength_0_100 / badges / alerts filled in (derived).
    Output:
      - response for FMS_R Guided Results List UI.
    """
    priorities_summary = build_priorities_summary(user_priorities)

    filtered = apply_filters(
        ranked_products,
        price_range=filter_price_range,
        availability=filter_availability,
        certifications=filter_certifications,
    )

    sorted_view = sort_products(filtered, sort_by=sort_by)

    def to_card(p: ProductCardData) -> ResultCard:
        price_text = None
        if p.price_per_serving is not None:
            price_text = f"${p.price_per_serving:.2f} per serving"
        elif p.price_amount is not None:
            price_text = f"${p.price_amount:.2f}"

        return ResultCard(
            product_id=p.product_id,
            product_name=p.product_name,
            trust_score_0_100=p.trust_score_0_100,
            match_strength_0_100=p.match_strength_0_100,
            evidence_badges=p.evidence_badges[:5],
            safety_alerts=p.safety_alerts[:3],
            price_text=price_text,
            price_comparison_text=None,
        )

    best_matches = [to_card(p) for p in sorted_view[:3]]
    results = [to_card(p) for p in sorted_view]

    return GuidedResultsResponse(
        priorities_summary=priorities_summary,
        best_matches=best_matches,
        results=results,
        sort_applied=sort_by,
        filters_applied={
            "price_range": sorted(filter_price_range) if filter_price_range else None,
            "availability": sorted(filter_availability) if filter_availability else None,
            "certifications": sorted(filter_certifications) if filter_certifications else None,
        },
    )



if __name__ == "__main__":
    user = UserPriorities(safety_importance=5, evidence_strength_preference=4, price_sensitivity=2, brand_reputation_weight=3)

    ranked = [
        ProductCardData(
            product_id=1,
            product_name="Magnesium 250mg Tablets",
            trust_score_0_100=86,
            match_strength_0_100=78,
            evidence_badges=["clinical_trials", "high_dose"],
            safety_alerts=["Caution with blood thinners"],
            price_amount=11.89,
            price_range_flag="$",
            availability_flags={"in_stock_flag"},
            certifications={"USP"},
            evidence_score_0_100=80,
        ),
        ProductCardData(
            product_id=2,
            product_name="Magnesium Gummies",
            trust_score_0_100=72,
            match_strength_0_100=60,
            evidence_badges=["limited_evidence"],
            safety_alerts=[],
            price_amount=18.99,
            price_range_flag="$$",
            availability_flags={"in_stock_flag", "subscription_available_flag"},
            certifications=set(),
            evidence_score_0_100=55,
        ),
    ]

    payload = build_guided_results(
        ranked,
        user_priorities=user,
        sort_by="trust_score",
        filter_price_range={"$", "$$"},
        filter_availability={"in_stock_flag"},
        filter_certifications=None,
    )

    print(payload)
