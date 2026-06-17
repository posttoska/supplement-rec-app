from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional, Set


# fit_goal_candidates
# fit_goal_evidence_snippets
# fit_goal_confidence
# fit_goal_rule_trace
# fit_goal_sources
# claims
# category_primary_flag
PRIMARY_GOALS: Set[str] = {
    "energy",
    "sleep",
    "immune_support",
    "cognition",
    "joint_health",
    "digestive_health",
    "general_wellness",
}

# fit_sub_goal_candidates
# fit_sub_goal_evidence_snippets
# fit_sub_goal_confidence
# claims
# category_sub_flag
SUB_GOALS: Set[str] = {
    "fatigue",
    "workout_performance",
    "daily_focus",
}


# safety_score_0_100
# evidence_score_0_100
# GENERAL WELLNEES
# general_wellness handling (temporary MVP rule):
# if user.primary_goal == "general_wellness":
#   prioritize "overall quality" over goal-fit:
#   rank mainly by: safety_score_0_100 + ev


@dataclass
class UserQS1:
    """
    QS1 user inputs:
      - primary_goal (required)
      - sub_goal (optional)
    """
    primary_goal: str
    sub_goal: Optional[str] = None


def validate_qs1(user: UserQS1) -> UserQS1:
    """
    Validates QS1 values against the fixed lists.
    Raises ValueError on invalid input.
    """
    if user.primary_goal not in PRIMARY_GOALS:
        raise ValueError(
            f"Invalid primary_goal: {user.primary_goal}. Allowed: {sorted(PRIMARY_GOALS)}"
        )

    if user.sub_goal is not None and user.sub_goal not in SUB_GOALS:
        raise ValueError(
            f"Invalid sub_goal: {user.sub_goal}. Allowed: {sorted(SUB_GOALS)}"
        )

    return user


# -----------------------------
# Example usage
# -----------------------------
if __name__ == "__main__":
    user = UserQS1(primary_goal="sleep", sub_goal="daily_focus")
    validate_qs1(user)
    print("QS1 OK:", user)
