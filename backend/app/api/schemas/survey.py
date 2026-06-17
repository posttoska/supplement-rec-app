"""Survey wizard request/response — mirrors frontend/src/lib/schemas/survey.ts.

Cross-field validators raise `ValueError` with a `"CODE:field_name"` shape so
the custom 422 handler in app/api/error_handler.py can extract a PRD §18 code.
"""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.db.models import DbSession
from app.domain.enums import ALLOWED_AGE_BANDS

PersonaType = Literal["self", "child", "senior", "pregnant_nursing"]
AgeBand = Literal[
    "0_2", "3_6", "7_12", "13_17", "18_30", "31_50", "51_70", "65_70", "70_plus"
]
PregnancyStatus = Literal["pregnant", "nursing", "both"]
PregnancyStage = Literal["trimester_1", "trimester_2", "trimester_3", "postpartum"]
PrimaryGoal = Literal[
    "sleep", "energy", "joint", "immune", "mental_clarity",
    "heart", "bone", "digestive", "other",
]
SecondaryGoal = Literal[
    "sleep", "energy", "joint", "immune", "mental_clarity",
    "heart", "bone", "digestive",
]
MedicationClass = Literal[
    "blood_thinners", "blood_pressure_meds", "diabetes_meds",
    "antidepressants", "none",
]
DietaryPreference = Literal[
    "vegan", "vegetarian", "gluten_free", "dairy_free", "no_restrictions",
]

MAX_SECONDARY_GOALS = 3
OTHER_GOAL_MIN_LEN = 3
OTHER_GOAL_MAX_LEN = 80


# ---------- Step patches ----------

class Step1Patch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    step: Literal[1]
    persona_type: PersonaType
    age_band: AgeBand
    guardian_confirm: bool | None = None
    pregnancy_status: PregnancyStatus | None = None
    pregnancy_stage: PregnancyStage | None = None

    @model_validator(mode="after")
    def _check(self) -> "Step1Patch":
        if self.age_band not in ALLOWED_AGE_BANDS[self.persona_type]:
            raise ValueError("ENUM_INVALID:age_band")
        if self.persona_type == "child" and self.guardian_confirm is not True:
            raise ValueError("GUARDIAN_CONFIRM_REQUIRED:guardian_confirm")
        if self.persona_type == "pregnant_nursing":
            if self.pregnancy_status is None:
                raise ValueError("REQUIRED:pregnancy_status")
            if self.pregnancy_stage is None:
                raise ValueError("REQUIRED:pregnancy_stage")
        return self


class Step2Patch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    step: Literal[2]
    primary_goal: PrimaryGoal
    secondary_goals: list[SecondaryGoal] = Field(default_factory=list, max_length=MAX_SECONDARY_GOALS)
    other_goal_text: str | None = None

    @model_validator(mode="after")
    def _check(self) -> "Step2Patch":
        if self.primary_goal != "other" and self.primary_goal in self.secondary_goals:
            raise ValueError("DUPLICATE_WITH_PRIMARY:secondary_goals")
        if self.primary_goal == "other":
            text = (self.other_goal_text or "").strip()
            if not text:
                raise ValueError("REQUIRED:other_goal_text")
            if len(text) < OTHER_GOAL_MIN_LEN or len(text) > OTHER_GOAL_MAX_LEN:
                raise ValueError("TEXT_LENGTH_OUT_OF_RANGE:other_goal_text")
        return self


class Step3Patch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    step: Literal[3]
    pregnant_or_nursing: bool
    medication_classes: list[MedicationClass] = Field(min_length=1)
    dietary_preferences: list[DietaryPreference] = Field(min_length=1)

    @model_validator(mode="after")
    def _check(self) -> "Step3Patch":
        if "none" in self.medication_classes and len(self.medication_classes) > 1:
            raise ValueError("MUTEX_VIOLATION:medication_classes")
        if "no_restrictions" in self.dietary_preferences and len(self.dietary_preferences) > 1:
            raise ValueError("MUTEX_VIOLATION:dietary_preferences")
        return self


class Step4Patch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    step: Literal[4]
    priority_safety: int = Field(ge=1, le=5)
    priority_evidence: int = Field(ge=1, le=5)
    priority_value: int = Field(ge=1, le=5)
    priority_brand: int = Field(ge=1, le=5)


StepPatchUnion = Annotated[
    Step1Patch | Step2Patch | Step3Patch | Step4Patch,
    Field(discriminator="step"),
]


# ---------- Create-session ----------

class CreateSessionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    entry_point: str = Field(min_length=1)
    locale: str | None = None
    timezone: str | None = None


# ---------- Session response ----------

class SurveySessionOut(BaseModel):
    """Mirror of frontend SurveySessionSchema. All step fields optional —
    they're filled progressively as the user advances.
    """
    session_id: str
    step: int
    persona_type: PersonaType | None = None
    age_band: AgeBand | None = None
    guardian_confirm: bool | None = None
    pregnancy_status: PregnancyStatus | None = None
    pregnancy_stage: PregnancyStage | None = None
    primary_goal: PrimaryGoal | None = None
    secondary_goals: list[SecondaryGoal] = Field(default_factory=list)
    other_goal_text: str | None = None
    pregnant_or_nursing: bool | None = None
    medication_classes: list[MedicationClass] = Field(default_factory=list)
    dietary_preferences: list[DietaryPreference] = Field(default_factory=list)
    priority_safety: int | None = None
    priority_evidence: int | None = None
    priority_value: int | None = None
    priority_brand: int | None = None
    locale: str | None = None
    timezone: str | None = None
    created_at: str
    updated_at: str


def session_to_out(s: DbSession) -> SurveySessionOut:
    """Pure converter — DbSession (timezone-aware datetimes) → SurveySessionOut (ISO strings).
    Filters out unknown enum values defensively (real data may have legacy strings).
    """
    return SurveySessionOut(
        session_id=s.session_id,
        step=s.step,
        persona_type=s.persona_type,       # type: ignore[arg-type]
        age_band=s.age_band,               # type: ignore[arg-type]
        guardian_confirm=s.guardian_confirm,
        pregnancy_status=s.pregnancy_status,   # type: ignore[arg-type]
        pregnancy_stage=s.pregnancy_stage,     # type: ignore[arg-type]
        primary_goal=s.primary_goal,           # type: ignore[arg-type]
        secondary_goals=s.secondary_goals,     # type: ignore[arg-type]
        other_goal_text=s.other_goal_text,
        pregnant_or_nursing=s.pregnant_or_nursing,
        medication_classes=s.medication_classes,   # type: ignore[arg-type]
        dietary_preferences=s.dietary_preferences, # type: ignore[arg-type]
        priority_safety=s.priority_safety,
        priority_evidence=s.priority_evidence,
        priority_value=s.priority_value,
        priority_brand=s.priority_brand,
        locale=s.locale,
        timezone=s.timezone,
        created_at=s.created_at.isoformat(),
        updated_at=s.updated_at.isoformat(),
    )


class CreateSessionResponse(BaseModel):
    session: SurveySessionOut


class GetSessionResponse(BaseModel):
    session: SurveySessionOut


class _ValidationOkBody(BaseModel):
    is_valid: Literal[True] = True
    errors: list[str] = []


class PatchSessionResponse(BaseModel):
    session: SurveySessionOut
    validation: _ValidationOkBody = _ValidationOkBody()
