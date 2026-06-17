def take_2_to_4(items):
    # Keep up to 4 items; return as-is if the list is shorter
    return items[:4] if len(items) >= 2 else items


def take_1_to_3(items):
    # Keep up to 3 items
    return items[:3] if len(items) >= 1 else items


def optional_take_1_to_2(items):
    # Optional section: keep at most 2 items
    return items[:2]


def optional_take_0_to_2(items):
    # Optional section: keep at most 2 items
    return items[:2]


def label(goal: str) -> str:
    # Convert snake_case goal names into readable text
    return goal.replace("_", " ").title()


def bucket(score: float) -> str:
    # Map a normalized score (0..1) into a simple label
    if score >= 0.67:
        return "High"
    if score >= 0.34:
        return "Medium"
    return "Low"


def format_money(value: float) -> str:
    # Format price as USD string
    return f"${value:.2f}"


def top_n(items, n=10):
    # Return only the first N ranked items
    return items[:n]


def build_explanations(ranked_products, user, excluded_products, get_product):
    header_notes = []
    if excluded_products:
        # Add a general note if some products were removed by filters
        header_notes.append("Filtered for safety based on your answers.")

    results = []

    for item in top_n(ranked_products, n=10):
        # Load the full product object by product_id
        p = get_product(item["product_id"])

        fit_reasons = []
        fit_reasons.append(f"Matches your primary goal: {label(user.primary_goal)}")

        # Add matched secondary goals if present
        matched_secondary_labels = [
            label(g) for g in user.secondary_goals if g in p.best_for_tags
        ]
        if matched_secondary_labels:
            fit_reasons.append("Also supports: " + ", ".join(matched_secondary_labels))

        fit_reasons.append("Aligned with your priorities (evidence/value/brand).")

        safety_summary = []
        if user.pregnant_or_nursing:
            safety_summary.append(
                "Pregnancy/nursing checked against product constraints."
            )
        if set(user.medication_classes) != {"none"}:
            safety_summary.append(
                "Screened for medication class interactions you selected."
            )
        if set(user.dietary_preferences) != {"no_restrictions"}:
            safety_summary.append("Filtered for your dietary preferences.")
        if not safety_summary:
            # Fallback when no safety-related notes were triggered
            safety_summary.append("No safety flags based on your inputs.")

        evidence_summary = []
        evidence_summary.append(f"Evidence level: {bucket(p.evidence_score)}")
        evidence_summary.append(f"Trust score: {p.product_trust_score}/100")

        value_summary = []
        if user.priority_value >= 4:
            # Show price-related note only when value matters to the user
            value_summary.append(f"Cost per dose: {format_money(p.cost_per_dose)}")

        tradeoffs = []
        if p.value_score < 0.4 and p.evidence_score > 0.7:
            tradeoffs.append("Stronger evidence but higher cost.")
        if p.brand_score < 0.4 and user.priority_brand >= 4:
            tradeoffs.append("Lower brand reputation vs other options.")

        # Build the final explanation block for one product
        results.append({
            "product_id": p.id,
            "fit_reasons": take_2_to_4(fit_reasons),
            "safety_summary": take_1_to_3(safety_summary),
            "evidence_summary": take_1_to_3(evidence_summary),
            "value_summary": optional_take_1_to_2(value_summary),
            "tradeoffs": optional_take_0_to_2(tradeoffs),
        })

    return {
        "header_notes": header_notes,
        "results": results,
    }