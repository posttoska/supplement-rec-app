def clamp(x, lo, hi):
    if x < lo:
        return lo
    if x > hi:
        return hi
    return x


def compute_goal_fit_score(product, primary, secondary):
    # product.best_for_tags: set[str], for example {"sleep", "energy"}
    tags = product.best_for_tags

    score = 0.0
    if primary in tags:
        score += 1.0

    # Secondary goals contribute less
    for g in secondary:
        if g in tags:
            score += 0.3

    # Normalize to 0..1
    return clamp(score, 0.0, 1.0)


def rank_products(eligible_products, user):
    # 1) Get user goals
    primary = user.primary_goal          # e.g. "sleep"
    secondary = user.secondary_goals     # list, max 3

    # 2) Convert sliders (1..5) into weights for evidence/value/brand
    # Weights must sum to 1 among evidence/value/brand
    sE = user.priority_evidence
    sV = user.priority_value 
    sB = user.priority_brand 

    sum_sv = sE + sV + sB
    w_evidence = sE / sum_sv
    w_value = sV / sum_sv
    w_brand = sB / sum_sv

    # Goal weight is always applied
    # Fixed-weight variant with normalization
    BASE_W_GOAL = 0.40
    remaining = 1.0 - BASE_W_GOAL
    w_goal = BASE_W_GOAL
    w_evidence = w_evidence * remaining
    w_value = w_value * remaining
    w_brand = w_brand * remaining

    ranked = []

    for p in eligible_products:
        # 3) Goal fit (0..1)
        goal_fit = compute_goal_fit_score(p, primary, secondary)

        # 4) Other product scores (0..1)
        evidence = p.evidence_score
        value = p.value_score
        brand = p.brand_score

        # 5) Trust score (0..100) -> 0..1
        trust01 = clamp(p.product_trust_score / 100.0, 0.0, 1.0)

        # Soft trust multiplier
        base_score = (
            w_goal * goal_fit +
            w_evidence * evidence +
            w_value * value +
            w_brand * brand
        )

        final_rank_score = base_score * (0.70 + 0.30 * trust01)

        ranked.append({
            "product_id": p.id,
            "final_rank_score": clamp(final_rank_score, 0.0, 1.0),
            "debug": {
                "goal_fit_score": goal_fit,
                "evidence_score": evidence,
                "value_score": value,
                "brand_score": brand,
                "trust01": trust01,
                "weights": {
                    "w_goal": w_goal,
                    "w_evidence": w_evidence,
                    "w_value": w_value,
                    "w_brand": w_brand,
                },
            },
        })

    # 6) Sort descending by final_rank_score
    ranked.sort(key=lambda x: x["final_rank_score"], reverse=True)

    return ranked