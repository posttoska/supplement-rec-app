from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set


# form_flag
FORMAT_FLAGS: Set[str] = {"capsules", "tablets", "powder", "liquid", "gummy"}

# dietary_flags
DIET_FLAGS: Set[str] = {
    "vegan",
    "vegetarian",
    "gluten_free",
    "dairy_free",
    "no_restrictions_flag", 
}


def _norm_flag(x: str) -> str:
    return x.strip().lower().replace(" ", "_").replace("-", "_")


def _norm_slider_1_5(x: Any, name: str) -> int:
    try:
        v = int(x)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be int 1..5, got: {x!r}")
    if v < 1 or v > 5:
        raise ValueError(f"{name} must be in 1..5, got: {v}")
    return v


def _normalize_dietary_restrictions(flags: Optional[Set[str]]) -> Set[str]:
    if not flags:
        return {"no_restrictions_flag"}

    out = {_norm_flag(f) for f in flags if f and f.strip()}
    unknown = out - DIET_FLAGS
    if unknown:
        raise ValueError(f"Invalid dietary restrictions: {sorted(unknown)}. Allowed: {sorted(DIET_FLAGS)}")


    if "no_restrictions_flag" in out and len(out) > 1:
        raise ValueError("no_restrictions_flag is exclusive (cannot be combined with other dietary flags)")

    return out


def _normalize_format_preferences(flags: Optional[Set[str]]) -> Set[str]:
    if not flags:
        return set()
    out = {_norm_flag(f) for f in flags if f and f.strip()}
    unknown = out - FORMAT_FLAGS
    if unknown:
        raise ValueError(f"Invalid format preferences: {sorted(unknown)}. Allowed: {sorted(FORMAT_FLAGS)}")
    return out



@dataclass
class ProductQS3Constraints:
    product_id: int
    form_flag: Optional[str] = None  
    dietary_flags: Set[str] = field(default_factory=set) 



@dataclass
class UserQS3:
    # sliders (1..5)
    safety_importance: Any
    evidence_strength_preference: Any
    price_sensitivity: Any
    brand_reputation_weight: Any


    format_preferences: Set[str] = field(default_factory=set)                
    dietary_restrictions: Set[str] = field(default_factory=lambda: {"no_restrictions_flag"}) 

# safety_score_0_100
# evidence_score_0_100
# value_score_0_100
# brand_reputation_score_0_100
# product_trust_score_0_100
def validate_qs3(user: UserQS3) -> UserQS3:
    user.safety_importance = _norm_slider_1_5(user.safety_importance, "safety_importance")
    user.evidence_strength_preference = _norm_slider_1_5(user.evidence_strength_preference, "evidence_strength_preference")
    user.price_sensitivity = _norm_slider_1_5(user.price_sensitivity, "price_sensitivity")
    user.brand_reputation_weight = _norm_slider_1_5(user.brand_reputation_weight, "brand_reputation_weight")

    user.format_preferences = _normalize_format_preferences(user.format_preferences)
    user.dietary_restrictions = _normalize_dietary_restrictions(user.dietary_restrictions)
    return user


def qs3_priority_weights(user: UserQS3) -> Dict[str, float]:
    """
    Converts 4 sliders (1..5) -> normalized weights (sum=1).
    These are NOT hard filters; just numbers for ranking phase.
    """
    validate_qs3(user)
    s = user.safety_importance
    e = user.evidence_strength_preference
    p = user.price_sensitivity
    b = user.brand_reputation_weight
    total = float(s + e + p + b)

    return {
        "w_safety": s / total,
        "w_evidence": e / total,
        "w_price": p / total,
        "w_brand": b / total,
    }


def eligibility_filter_qs3_preferences(
    products: List[ProductQS3Constraints],
    user: UserQS3,
    *,
    diet_fail_closed: bool = False,
    format_fail_closed: bool = False,
) -> Dict[str, Any]:

    validate_qs3(user)

    prefs = user.format_preferences  
    diets = user.dietary_restrictions

    eligible: List[ProductQS3Constraints] = []
    excluded: List[Dict[str, Any]] = []

    for p in products:
        reasons: List[str] = []


        if prefs:
            if p.form_flag is None:
                if format_fail_closed:
                    reasons.append("FORMAT_UNKNOWN")
            else:
                f = _norm_flag(p.form_flag)
                if f not in prefs:
                    reasons.append("FORMAT_MISMATCH")


        if "no_restrictions_flag" not in diets:
            if not p.dietary_flags:
                if diet_fail_closed:
                    reasons.append("DIET_FLAGS_UNKNOWN")
            else:
                pflags = {_norm_flag(x) for x in p.dietary_flags}

                product_universal = "no_restrictions_flag" in pflags

                for d in diets:
                    if product_universal:
                        continue
                    if d not in pflags:
                        reasons.append(f"DIET_{d.upper()}")

        if reasons:
            excluded.append({"product_id": p.product_id, "reasons": reasons})
        else:
            eligible.append(p)

    return {"eligible_products": eligible, "excluded_products": excluded}



if __name__ == "__main__":
    user = UserQS3(
        safety_importance=5,
        evidence_strength_preference=4,
        price_sensitivity=2,
        brand_reputation_weight=3,
        format_preferences={"capsules"},
        dietary_restrictions={"vegan", "gluten_free"},
    )

    products = [
        ProductQS3Constraints(product_id=1, form_flag="capsules", dietary_flags={"vegan", "gluten_free"}),
        ProductQS3Constraints(product_id=2, form_flag="tablets", dietary_flags={"vegetarian"}),
        ProductQS3Constraints(product_id=3, form_flag=None, dietary_flags=set()),
    ]

    print("weights:", qs3_priority_weights(user))
    out = eligibility_filter_qs3_preferences(products, user, diet_fail_closed=False, format_fail_closed=False)
    print("Eligible:", [p.product_id for p in out["eligible_products"]])
    print("Excluded:", out["excluded_products"])
