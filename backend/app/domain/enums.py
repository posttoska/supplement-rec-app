"""Enums and label maps used across the engine. PRD §7-§10 is authoritative."""

from typing import Final

# ---- Persona / age (PRD §7) ----

PERSONA_TYPES: Final[set[str]] = {"self", "child", "senior", "pregnant_nursing"}

ALLOWED_AGE_BANDS: Final[dict[str, set[str]]] = {
    "self":             {"18_30", "31_50", "51_70", "70_plus"},
    "child":            {"0_2", "3_6", "7_12", "13_17"},
    "senior":           {"65_70", "70_plus"},
    "pregnant_nursing": {"18_30", "31_50", "51_70", "70_plus"},
}

# Min/max year span the engine reasons over. None = open-ended.
AGE_BAND_RANGE: Final[dict[str, tuple[int, int | None]]] = {
    "0_2":     (0, 2),
    "3_6":     (3, 6),
    "7_12":    (7, 12),
    "13_17":   (13, 17),
    "18_30":   (18, 30),
    "31_50":   (31, 50),
    "51_70":   (51, 70),
    "65_70":   (65, 70),
    "70_plus": (70, None),
}

# ---- Goals (PRD §8) ----

PRIMARY_GOALS: Final[set[str]] = {
    "sleep", "energy", "joint", "immune", "mental_clarity",
    "heart", "bone", "digestive", "other",
}

# Aliases bridge the PRD's goal keys to the longer flag names the ingestion
# pipeline writes into `product_goals.goal_flag`. The engine treats any alias
# as a match when computing goal_fit. Extend this map as ingestion drifts.
GOAL_ALIASES: Final[dict[str, tuple[str, ...]]] = {
    "sleep":          ("sleep",),
    "energy":         ("energy",),
    "joint":          ("joint", "joint_health"),
    "immune":         ("immune", "immune_support"),
    "mental_clarity": ("mental_clarity", "cognition", "focus"),
    "heart":          ("heart", "heart_health", "cardiovascular"),
    "bone":           ("bone", "bone_health"),
    "digestive":      ("digestive", "digestive_health", "gut_health"),
    "other":          (),
}

# ---- Medication classes (PRD §9) ----

MED_FLAGS: Final[set[str]] = {
    "blood_thinners", "blood_pressure_meds", "diabetes_meds",
    "antidepressants", "none",
}

# ---- Dietary preferences (PRD §9) ----

DIET_FLAGS: Final[set[str]] = {
    "vegan", "vegetarian", "gluten_free", "dairy_free", "no_restrictions",
}

# ---- Restriction status flag enum (DB layer) ----

STATUS_RESTRICTED: Final[str] = "restricted"
STATUS_ALLOWED: Final[str] = "allowed"
STATUS_PARTIAL: Final[str] = "partially_allowed_restricted"
