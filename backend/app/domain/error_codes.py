"""Authoritative exclusion-reason codes emitted by Phase 1.

The PRD §12.2 subset is what the API surfaces to the frontend's
`filtered_for_safety.top_reasons`. Internal codes (AGE_*, SEX_*, FORMAT_*)
are kept granular for QA and analytics — the API can collapse them to PRD
codes at the boundary if needed.
"""

from typing import Final

# Life stage / persona
LIFE_STAGE_CHILD: Final[str]     = "LIFE_STAGE_CHILD"
LIFE_STAGE_SENIOR: Final[str]    = "LIFE_STAGE_SENIOR"
LIFE_STAGE_PREGNANCY: Final[str] = "LIFE_STAGE_PREGNANCY"

# Age range (internal — informational; PRD doesn't surface these)
AGE_TOO_YOUNG: Final[str] = "AGE_TOO_YOUNG"
AGE_TOO_OLD: Final[str]   = "AGE_TOO_OLD"

# Medication classes (PRD §12.2)
MED_BLOOD_THINNERS: Final[str]      = "MED_BLOOD_THINNERS"
MED_BLOOD_PRESSURE: Final[str]      = "MED_BLOOD_PRESSURE"
MED_DIABETES: Final[str]            = "MED_DIABETES"
MED_ANTIDEPRESSANTS: Final[str]     = "MED_ANTIDEPRESSANTS"

# Dietary preferences (PRD §12.2)
DIET_VEGAN: Final[str]       = "DIET_VEGAN"
DIET_VEGETARIAN: Final[str]  = "DIET_VEGETARIAN"
DIET_GLUTEN_FREE: Final[str] = "DIET_GLUTEN_FREE"
DIET_DAIRY_FREE: Final[str]  = "DIET_DAIRY_FREE"

# Sex restrictions (internal)
SEX_REQUIRED_FOR_SEX_SPECIFIC: Final[str] = "SEX_REQUIRED_FOR_SEX_SPECIFIC_PRODUCT"
SEX_FEMALE_ONLY: Final[str]               = "SEX_FEMALE_ONLY"
SEX_MALE_ONLY: Final[str]                 = "SEX_MALE_ONLY"
SEX_NOT_FOR_FEMALE: Final[str]            = "SEX_NOT_FOR_FEMALE"
SEX_NOT_FOR_MALE: Final[str]              = "SEX_NOT_FOR_MALE"

# Format (internal — not exercised in v1; no format slider in the survey)
FORMAT_MISMATCH: Final[str] = "FORMAT_MISMATCH"

# Map the medication class survey keys → PRD-style reason codes.
MED_CODE_FOR_CLASS: Final[dict[str, str]] = {
    "blood_thinners":      MED_BLOOD_THINNERS,
    "blood_pressure_meds": MED_BLOOD_PRESSURE,
    "diabetes_meds":       MED_DIABETES,
    "antidepressants":     MED_ANTIDEPRESSANTS,
}

# Map the dietary survey keys → PRD-style reason codes.
DIET_CODE_FOR_FLAG: Final[dict[str, str]] = {
    "vegan":       DIET_VEGAN,
    "vegetarian":  DIET_VEGETARIAN,
    "gluten_free": DIET_GLUTEN_FREE,
    "dairy_free":  DIET_DAIRY_FREE,
}
