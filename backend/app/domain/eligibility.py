from app.domain.enums import AGE_BAND_RANGE, STATUS_RESTRICTED
from app.domain.error_codes import (
    AGE_TOO_OLD,
    AGE_TOO_YOUNG,
    DIET_CODE_FOR_FLAG,
    LIFE_STAGE_CHILD,
    LIFE_STAGE_PREGNANCY,
    LIFE_STAGE_SENIOR,
    MED_CODE_FOR_CLASS,
    SEX_FEMALE_ONLY,
    SEX_MALE_ONLY,
    SEX_REQUIRED_FOR_SEX_SPECIFIC,
)
from app.domain.models import CandidateProduct, ExclusionRecord, UserSurvey


def phase1_filter(
    survey: UserSurvey,
    candidates: list[CandidateProduct],
) -> tuple[list[CandidateProduct], list[ExclusionRecord]]:
    eligible: list[CandidateProduct] = []
    excluded: list[ExclusionRecord] = []

    user_age_min, user_age_max = _age_band_to_range(survey.age_band)
    inferred_sex = _infer_sex(survey)
    meds_active = "none" not in survey.medication_classes
    diet_active = "no_restrictions" not in survey.dietary_preferences

    for p in candidates:
        reasons: list[str] = []

        # 1) Age range against product's declared min/max (fail-open if null)
        if p.min_age_years is not None and user_age_max is not None and user_age_max < p.min_age_years:
            reasons.append(AGE_TOO_YOUNG)
        if p.max_age_years is not None and user_age_min > p.max_age_years:
            reasons.append(AGE_TOO_OLD)

        # 2) Life-stage / persona vs population_pairs
        population = _parse_pairs(p.population_pairs)
        if survey.persona_type == "child" and population.get("child") == STATUS_RESTRICTED:
            reasons.append(LIFE_STAGE_CHILD)
        if survey.persona_type == "senior" and population.get("senior") == STATUS_RESTRICTED:
            reasons.append(LIFE_STAGE_SENIOR)
        if survey.pregnant_or_nursing or survey.persona_type == "pregnant_nursing":
            if population.get("pregnant") == STATUS_RESTRICTED or population.get("nursing") == STATUS_RESTRICTED:
                if LIFE_STAGE_PREGNANCY not in reasons:
                    reasons.append(LIFE_STAGE_PREGNANCY)

        # 3) Medication classes
        if meds_active:
            for med in survey.medication_classes:
                if med == "none":
                    continue
                if med in p.med_interaction_flags:
                    code = MED_CODE_FOR_CLASS.get(med)
                    if code and code not in reasons:
                        reasons.append(code)

        # 4) Dietary preferences (status-flag-aware)
        if diet_active:
            diet = _parse_pairs(p.dietary_pairs)
            for d in survey.dietary_preferences:
                if d == "no_restrictions":
                    continue
                status = diet.get(d)
                if status == STATUS_RESTRICTED:
                    code = DIET_CODE_FOR_FLAG.get(d)
                    if code and code not in reasons:
                        reasons.append(code)

        # 5) Sex restrictions (best effort — survey has no biological_sex field yet)
        sex_pairs = _parse_pairs(p.sex_restriction_pairs)
        if sex_pairs:
            any_restricted = any(v == STATUS_RESTRICTED for v in sex_pairs.values())
            if any_restricted:
                if inferred_sex is None:
                    if SEX_REQUIRED_FOR_SEX_SPECIFIC not in reasons:
                        reasons.append(SEX_REQUIRED_FOR_SEX_SPECIFIC)
                else:
                    if sex_pairs.get("female_only") == STATUS_RESTRICTED and inferred_sex != "female":
                        reasons.append(SEX_FEMALE_ONLY)
                    if sex_pairs.get("male_only") == STATUS_RESTRICTED and inferred_sex != "male":
                        reasons.append(SEX_MALE_ONLY)

        if reasons:
            excluded.append(ExclusionRecord(product_id=p.product_id, reason_codes=reasons))
        else:
            eligible.append(p)

    return eligible, excluded


# ---- helpers ----

def _age_band_to_range(band: str) -> tuple[int, int | None]:
    return AGE_BAND_RANGE.get(band, (0, None))


def _parse_pairs(pairs: list[str]) -> dict[str, str]:
    """['pregnant:restricted', 'nursing:allowed'] → {'pregnant': 'restricted', ...}.
    A bare flag with no `:status` is treated as restricted (defensive default —
    the DB query already coalesces nulls, this is belt-and-braces).
    """
    out: dict[str, str] = {}
    for raw in pairs:
        if ":" in raw:
            k, v = raw.split(":", 1)
            out[k] = v
        else:
            out[raw] = STATUS_RESTRICTED
    return out


def _infer_sex(survey: UserSurvey) -> str | None:
    """The survey has no explicit biological_sex field; infer female only
    when the persona is pregnant_nursing. Everything else stays None.
    """
    if survey.persona_type == "pregnant_nursing":
        return "female"
    return None
