def eligibility_filter(products, user):
    eligible = []
    excluded = []  # [{"product_id": ..., "reasons": [...]}]

    for p in products:
        reasons = []

        # 1) Life-stage / persona checks
        if user.persona_type == "child" and not p.allowed_child:
            reasons.append("LIFE_STAGE_CHILD")

        if user.persona_type == "senior" and not p.allowed_senior:
            reasons.append("LIFE_STAGE_SENIOR")

        if (
            user.persona_type == "pregnant_nursing" or user.pregnant_or_nursing is True
        ) and not p.allowed_pregnancy:
            reasons.append("LIFE_STAGE_PREGNANCY")

        # 2) Medication class constraints
        # user.medication_classes = {"blood_thinners", "diabetes_meds", ...} or {"none"}
        if "none" not in user.medication_classes:
            if "blood_thinners" in user.medication_classes and p.contra_med_blood_thinners:
                reasons.append("MED_BLOOD_THINNERS")
            if "blood_pressure_meds" in user.medication_classes and p.contra_med_blood_pressure:
                reasons.append("MED_BLOOD_PRESSURE")
            if "diabetes_meds" in user.medication_classes and p.contra_med_diabetes:
                reasons.append("MED_DIABETES")
            if "antidepressants" in user.medication_classes and p.contra_med_antidepressants:
                reasons.append("MED_ANTIDEPRESSANTS")

        # 3) Dietary preferences constraints
        # user.dietary_preferences = {"vegan", "gluten_free"} or {"no_restrictions"}
        if "no_restrictions" not in user.dietary_preferences:
            if "vegan" in user.dietary_preferences and not p.is_vegan:
                reasons.append("DIET_VEGAN")
            if "vegetarian" in user.dietary_preferences and not p.is_vegetarian:
                reasons.append("DIET_VEGETARIAN")
            if "gluten_free" in user.dietary_preferences and not p.is_gluten_free:
                reasons.append("DIET_GLUTEN_FREE")
            if "dairy_free" in user.dietary_preferences and not p.is_dairy_free:
                reasons.append("DIET_DAIRY_FREE")

        # Result
        if not reasons:
            eligible.append(p)
        else:
            excluded.append({
                "product_id": p.id,
                "reasons": reasons
            })

    return {
        "eligible_products": eligible,
        "excluded_products": excluded
    }