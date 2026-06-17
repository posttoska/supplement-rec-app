from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple


# -----------------------------
# QS2 (User Profile) enums
# -----------------------------

# min_age_years
# max_age_years
# age_restriction_snippets
AGE_BANDS: Set[str] = {"<18", "18-30", "31-50", "51-70", "70+"}

# min_age_years
# max_age_years
SEX_VALUES: Set[str] = {"male", "female"}


MED_FLAGS: Set[str] = {
    "none",
    "blood_thinners",
    "blood_pressure_meds",
    "diabetes_meds",
    "antidepressants",
}


SEX_RESTRICTION_FLAGS: Set[str] = {
    "female_only",
    "male_only",
    "not_for_female",
    "not_for_male",
}


def _age_band_to_range(age_band: str) -> Tuple[int, Optional[int]]:
    
    band = age_band.strip().replace("–", "-")
    if band == "<18":
        return 0, 17
    if band == "18-30":
        return 18, 30
    if band == "31-50":
        return 31, 50
    if band == "51-70":
        return 51, 70
    if band == "70+":
        return 70, None
    raise ValueError(f"Invalid age_band: {age_band}. Allowed: {sorted(AGE_BANDS)}")


def _normalize_med_flags(flags: Optional[Set[str]]) -> Set[str]:
    if not flags:
        return {"none"}
    out = {f.strip().lower() for f in flags if f and f.strip()}
    unknown = out - MED_FLAGS
    if unknown:
        raise ValueError(f"Invalid medication flags: {sorted(unknown)}. Allowed: {sorted(MED_FLAGS)}")
    # if user selected any real meds, drop "none"
    if out != {"none"} and "none" in out:
        out.remove("none")
    return out or {"none"}


def _normalize_sex(sex: Optional[str]) -> Optional[str]:
    if sex is None:
        return None
    s = sex.strip().lower()
    if s in {"m", "male"}:
        return "male"
    if s in {"f", "female"}:
        return "female"
    raise ValueError(f"Invalid biological_sex: {sex}. Allowed: {sorted(SEX_VALUES)} or None")


# -----------------------------
# Minimal product fields needed for QS2 hard filtering
# (aligns with your OneTableProductDBV1: min/max age, population_flags, sex_restriction_flags, med_interaction_flags)
# -----------------------------
@dataclass
class ProductProfileConstraints:
    product_id: int

    # age constraints from raw (nullable in DB)
    min_age_years: Optional[int] = None
    max_age_years: Optional[int] = None

    # restricted populations (your meaning: if flag present => disallowed)
    # examples: {"pregnant", "nursing", "child", "senior"}
    population_flags: Set[str] = field(default_factory=set)

    # sex-specific restrictions
    # examples: {"female_only"} or {"not_for_male"}
    sex_restriction_flags: Set[str] = field(default_factory=set)

    # medication interaction flags (high-level categories)
    # examples: {"blood_thinners", "diabetes_meds"}
    med_interaction_flags: Set[str] = field(default_factory=set)


@dataclass
class UserQS2:
    """
    QS2 user inputs:
      - age_band (required)
      - biological_sex (optional, but recommended)
      - pregnant_or_nursing (required bool)
      - medication_flags (required, default {"none"})
    """
    age_band: str
    biological_sex: Optional[str] = None
    pregnant_or_nursing: bool = False
    medication_flags: Set[str] = field(default_factory=lambda: {"none"})


def validate_qs2(user: UserQS2) -> UserQS2:
    band = user.age_band.strip().replace("–", "-")
    if band not in AGE_BANDS:
        raise ValueError(f"Invalid age_band: {user.age_band}. Allowed: {sorted(AGE_BANDS)}")
    user.age_band = band

    user.biological_sex = _normalize_sex(user.biological_sex)
    user.medication_flags = _normalize_med_flags(user.medication_flags)
    return user


def eligibility_filter_qs2_profile(
    products: List[ProductProfileConstraints],
    user: UserQS2,
) -> Dict[str, Any]:
    """
    Phase 1.2 (hard filtering): user profile constraints
    Returns:
      {
        "eligible_products": [ProductProfileConstraints, ...],
        "excluded_products": [{"product_id": int, "reasons": [str, ...]}, ...]
      }
    """
    validate_qs2(user)
    u_min, u_max = _age_band_to_range(user.age_band)
    meds = user.medication_flags

    eligible: List[ProductProfileConstraints] = []
    excluded: List[Dict[str, Any]] = []

    for p in products:
        reasons: List[str] = []

        # --- Age hard checks (fail-open if product has no constraints) ---
        if p.min_age_years is not None:
            # If user's whole band is below required min => exclude
            if u_max is not None and u_max < p.min_age_years:
                reasons.append("AGE_TOO_YOUNG")
        if p.max_age_years is not None:
            # If user's whole band is above allowed max => exclude
            if u_min > p.max_age_years:
                reasons.append("AGE_TOO_OLD")

        # population_flags shortcut (your table semantics: flag => restricted)
        # For <18 band, treat as child persona
        if user.age_band == "<18" and "child" in p.population_flags:
            reasons.append("LIFE_STAGE_CHILD")
        if user.age_band == "70+" and "senior" in p.population_flags:
            reasons.append("LIFE_STAGE_SENIOR")

        # --- Pregnancy / nursing ---
        if user.pregnant_or_nursing:
            if "pregnant" in p.population_flags or "nursing" in p.population_flags:
                reasons.append("LIFE_STAGE_PREGNANT_OR_NURSING")

        # --- Medication flags ---
        if "none" not in meds:
            for med in meds:
                if med in p.med_interaction_flags:
                    reasons.append(f"MED_{med.upper()}")  # e.g., MED_BLOOD_THINNERS

        # --- Sex restrictions (only if product is sex-specific) ---
        # If user sex unknown and product is sex-specific => exclude (hard filter).
        sex_flags = p.sex_restriction_flags & SEX_RESTRICTION_FLAGS
        if sex_flags:
            if user.biological_sex is None:
                reasons.append("SEX_REQUIRED_FOR_SEX_SPECIFIC_PRODUCT")
            else:
                if "female_only" in sex_flags and user.biological_sex != "female":
                    reasons.append("SEX_FEMALE_ONLY")
                if "male_only" in sex_flags and user.biological_sex != "male":
                    reasons.append("SEX_MALE_ONLY")
                if "not_for_female" in sex_flags and user.biological_sex == "female":
                    reasons.append("SEX_NOT_FOR_FEMALE")
                if "not_for_male" in sex_flags and user.biological_sex == "male":
                    reasons.append("SEX_NOT_FOR_MALE")

        if reasons:
            excluded.append({"product_id": p.product_id, "reasons": reasons})
        else:
            eligible.append(p)

    return {"eligible_products": eligible, "excluded_products": excluded}


# -----------------------------
# Example usage
# -----------------------------
if __name__ == "__main__":
    products = [
        ProductProfileConstraints(
            product_id=1,
            min_age_years=18,
            population_flags={"pregnant"},  # restricted
            sex_restriction_flags=set(),
            med_interaction_flags={"blood_thinners"},
        ),
        ProductProfileConstraints(
            product_id=2,
            min_age_years=None,
            max_age_years=None,
            population_flags=set(),
            sex_restriction_flags={"female_only"},
            med_interaction_flags=set(),
        ),
    ]

    user = UserQS2(
        age_band="18-30",
        biological_sex="male",
        pregnant_or_nursing=False,
        medication_flags={"blood_thinners"},
    )

    out = eligibility_filter_qs2_profile(products, user)
    print("Eligible:", [p.product_id for p in out["eligible_products"]])
    print("Excluded:", out["excluded_products"])
