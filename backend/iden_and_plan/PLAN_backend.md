# Backend — Plan & Reference

> **Scope.** This document summarises every file inside the two subfolders of `backend/iden_and_plan/`:
> - [`pseudocode/`](pseudocode/) — first-pass algorithm prototypes (QS1, QS2, QS3, RS)
> - [`scripts_q/`](scripts_q/) — cleaner re-implementations of the same flow (step1, step2, step3)
>
> Companion docs: [`../../docs/PLAN_GAIA_GRADE_PRD_specification.md`](../../docs/PLAN_GAIA_GRADE_PRD_specification.md) (PRD) · [`../../data_scraping/PLAN_data_scraping_pipeline.md`](../../data_scraping/PLAN_data_scraping_pipeline.md) (ingestion pipeline) · [`../../DB_description/PLAN_DB_STRUCTURE.md`](../../DB_description/PLAN_DB_STRUCTURE.md) (DB).

---

## 0. The big idea

The backend is the **recommendation engine** that sits between the database and the frontend. Given:
- A user's survey answers (persona, age, goals, safety profile, slider priorities)
- A pool of pre-scored products in the database (raw facts + `_dl` derived scores)

…it produces a **ranked, explained list of supplements** suitable for that specific user.

The engine has three sequential phases — and that three-phase contract is the *single most important architectural fact* about the backend. It's the same shape that the PRD specifies (§12), the ingestion pipeline assumes, and the frontend will display:

```
              eligibility filter (hard gates)
                        │
                        ▼
              ranking among eligible products (weighted score)
                        │
                        ▼
              explanation generation (per-product bullets)
                        │
                        ▼
              top-N cards, ready for the frontend
```

Important: **none of this is wired into a server yet.** The two folders here contain pure functions and dataclasses — algorithm prototypes that will be lifted into a future API layer (FastAPI is the planned stack). The PRD's API endpoints (`POST /v1/survey-sessions`, `PATCH …/{id}`, `POST …/compute`, `GET /v1/recommendations/{id}`) **do not exist as code yet**.

---

## 1. The two folders — what they are and why both exist

This codebase has **two parallel implementations** of the same algorithm at different maturities:

| Folder | Era | Style | What it covers |
|--------|------|-------|----------------|
| [`pseudocode/`](pseudocode/) | First pass — early Feb 2026 | Heavily typed dataclasses, validation-heavy, mirrors the survey wizard step structure (QS1/QS2/QS3) | Each step's user input + per-step eligibility filter, slider-to-weight conversion, and a UI-shaped result builder (`RS.py`) |
| [`scripts_q/`](scripts_q/) | Second pass — early April 2026 | Plain Python, fewer dataclasses, closer to the eventual API surface | One combined eligibility filter, one ranking function with the canonical weighted formula, one explanation-card builder |

These are **not in conflict** — `scripts_q/` is a cleaner restatement of the same logic. The pseudocode is more granular (per-survey-step) and explanatory; the scripts_q is more cohesive (per-recommendation-phase) and closer to what would actually run in production.

**For implementation reference, the canonical mapping is:**

| Phase | Pseudocode | Scripts_q |
|-------|-----------|-----------|
| 1. Eligibility filtering | `QS2.py::eligibility_filter_qs2_profile` + `QS3.py::eligibility_filter_qs3_preferences` (one filter per survey step) | `step1.py::eligibility_filter` (one combined filter) |
| 2. Ranking | (slider-to-weight in `QS3.py::qs3_priority_weights`; ranking math is implicit) | `step2.py::rank_products` (full canonical formula) |
| 3. Explanation generation | `RS.py::build_guided_results` (UI-shaped) | `step3.py::build_explanations` (cards) |

Both versions are kept here because:
- The pseudocode locks down the **enums and validation rules** (PRIMARY_GOALS, MED_FLAGS, AGE_BANDS, FORMAT_FLAGS, DIET_FLAGS) more precisely than scripts_q does.
- The scripts_q version captures the **canonical ranking formula** more cleanly.
- Eventually one or the other gets lifted into the API; until then, both are reference material.

---

## 2. Folder layout

```
backend/iden_and_plan/
├── PLAN_backend.md                       ← this file
│
├── pseudocode/                           ← First-pass per-survey-step prototypes (Feb 2026)
│   ├── QS1.py    81 lines  · primary_goal + sub_goal validation
│   ├── QS2.py   235 lines  · safety profile (Phase 1 hard filter)
│   ├── QS3.py   191 lines  · preferences (Phase 2 hard filter + slider-to-weight)
│   └── RS.py    290 lines  · result-set / cards / sort+filter builder
│
└── scripts_q/                            ← Second-pass per-phase rewrites (Apr 2026)
    ├── step1.py   56 lines  · combined eligibility hard filter
    ├── step2.py   96 lines  · weighted ranking with the canonical formula
    └── step3.py  112 lines  · explanation-card builder (top-10)
```

---

## 3. `pseudocode/` — first-pass survey-step prototypes

Mirrors the survey wizard one-step-per-file. The naming convention:
- **QS** = "Question Step" (survey step in the wizard)
- **RS** = "Result Set" (the post-survey results page)

### 3.1 `QS1.py` — Survey Step 1 (goal selection)

**Purpose:** validate the user's primary and optional secondary goal.

**Constants:**
```python
PRIMARY_GOALS = {
    "energy", "sleep", "immune_support", "cognition",
    "joint_health", "digestive_health", "general_wellness"
}
SUB_GOALS = {"fatigue", "workout_performance", "daily_focus"}
```

**Dataclass:**
- `UserQS1(primary_goal: str, sub_goal: Optional[str] = None)`

**Function:**
- `validate_qs1(user) -> UserQS1` — raises `ValueError` if either field is outside its allowed set; returns the validated user otherwise.

**Notes:**
- Pure validation. No filtering at this step — goals are used downstream in ranking, not in the hard filter.
- A leading inline comment hints at a special case for `general_wellness` ("temporary MVP rule: rank mainly by safety + evidence rather than goal-fit") — the rule is described but not implemented in this file.
- Slight enum drift from the PRD: the PRD's primary-goal list (§8.2) names `joint`, `mental_clarity`, `heart`, `bone`, `digestive`, plus `other`. The pseudocode uses `joint_health`, `cognition`, `digestive_health`, `general_wellness` and has no `heart`/`bone`/`other`. **The PRD wins for implementation.** The pseudocode is older and slightly out of date.

### 3.2 `QS2.py` — Survey Step 2 (safety profile, Phase 1 hard filter)

**Purpose:** capture the user's age, sex, pregnancy status, and medication classes; hard-filter products that violate any of those constraints.

**Constants:**
```python
AGE_BANDS    = {"<18", "18-30", "31-50", "51-70", "70+"}
SEX_VALUES   = {"male", "female"}
MED_FLAGS    = {"none", "blood_thinners", "blood_pressure_meds",
                "diabetes_meds", "antidepressants"}
SEX_RESTRICTION_FLAGS = {"female_only", "male_only",
                         "not_for_female", "not_for_male"}
```

**Helpers:**
- `_age_band_to_range(age_band) -> (int, Optional[int])` — converts a band to a `(min, max)` tuple. `<18` → `(0, 17)`, `70+` → `(70, None)`, etc.
- `_normalize_med_flags(flags)` — defaults to `{"none"}` when empty; **drops `"none"`** if any real med is also selected (auto-resolution of the partial mutex case before the strict check); raises on unknown flags.
- `_normalize_sex(sex)` — accepts `m`/`male`/`f`/`female` (case-insensitive), returns canonical `male`/`female` or `None`.

**Dataclasses:**
- `ProductProfileConstraints` — minimal product fields needed for the filter: `product_id`, `min_age_years`, `max_age_years`, `population_flags: Set[str]` (e.g. `{"pregnant", "child"}`), `sex_restriction_flags`, `med_interaction_flags`.
- `UserQS2(age_band, biological_sex, pregnant_or_nursing, medication_flags)`.

**Filter function:** `eligibility_filter_qs2_profile(products, user) -> {eligible_products, excluded_products}`

Hard-checks each product against the user. **Reason codes emitted on exclusion:**

| Code | Trigger |
|------|---------|
| `AGE_TOO_YOUNG` | User's whole age band is below `product.min_age_years` |
| `AGE_TOO_OLD` | User's lower bound is above `product.max_age_years` |
| `LIFE_STAGE_CHILD` | User band is `<18` AND product has `child` in `population_flags` |
| `LIFE_STAGE_SENIOR` | User band is `70+` AND product has `senior` in `population_flags` |
| `LIFE_STAGE_PREGNANT_OR_NURSING` | User is pregnant/nursing AND product has `pregnant`/`nursing` in `population_flags` |
| `MED_<CLASS>` (e.g. `MED_BLOOD_THINNERS`) | User selected a med class that's in `product.med_interaction_flags` |
| `SEX_REQUIRED_FOR_SEX_SPECIFIC_PRODUCT` | Product is sex-specific but user didn't supply a sex |
| `SEX_FEMALE_ONLY` / `SEX_MALE_ONLY` | Product is `female_only`/`male_only` and user is the wrong sex |
| `SEX_NOT_FOR_FEMALE` / `SEX_NOT_FOR_MALE` | Product explicitly excludes user's sex |

**Behavioural rules:**
- **Fail-open for unknown product fields.** If `product.min_age_years is None`, the age check passes (no constraint set, no exclusion).
- **Fail-closed for missing user sex when product is sex-specific** — `SEX_REQUIRED_FOR_SEX_SPECIFIC_PRODUCT` is a hard exclusion. This is by design — better to drop a product than show a sex-specific one without confirming sex.
- The PRD's exclusion-code list (§12.2) names `LIFE_STAGE_PREGNANCY` (singular). The pseudocode emits `LIFE_STAGE_PREGNANT_OR_NURSING`. Same intent, slightly different label — use the PRD's value when wiring up frontend i18n.

### 3.3 `QS3.py` — Survey Step 3 (preferences, Phase 2 hard filter + slider weights)

**Purpose:**
1. Hard-filter products that don't match the user's format/dietary preferences.
2. Convert the four 1–5 priority sliders into normalized weights (`w_safety`, `w_evidence`, `w_price`, `w_brand`) summing to 1 — feeds the ranking phase later.

**Constants:**
```python
FORMAT_FLAGS = {"capsules", "tablets", "powder", "liquid", "gummy"}
DIET_FLAGS   = {"vegan", "vegetarian", "gluten_free", "dairy_free", "no_restrictions_flag"}
```

**Helpers:**
- `_norm_flag(x)` — canonicalises strings: lowercase + replace spaces and hyphens with underscores.
- `_norm_slider_1_5(x, name)` — strict 1–5 integer validation; raises with a named error.
- `_normalize_dietary_restrictions(flags)` — defaults to `{"no_restrictions_flag"}` when empty; **enforces strict mutex**: `no_restrictions_flag` cannot be combined with anything else (raises). Raises on unknown flags.
- `_normalize_format_preferences(flags)` — empty input ⇒ no preference (no filtering); otherwise enforces enum.

**Dataclasses:**
- `ProductQS3Constraints(product_id, form_flag, dietary_flags)`.
- `UserQS3(safety_importance, evidence_strength_preference, price_sensitivity, brand_reputation_weight, format_preferences, dietary_restrictions)`.

**Function:** `qs3_priority_weights(user) -> {w_safety, w_evidence, w_price, w_brand}`

```python
total = s + e + p + b   # sliders 1..5 each
return {
    "w_safety":   s / total,
    "w_evidence": e / total,
    "w_price":    p / total,
    "w_brand":    b / total,
}
```

These are the **rank-time weights**. The PRD §12.3 specifies the same shape: "convert slider values (1–5) to weights that sum to 1". Important caveat: **the PRD says the safety slider does NOT enter ranking math** — it tunes strictness thresholds in eligibility filtering only. The pseudocode here returns `w_safety` anyway; whoever wires this up must drop `w_safety` from the ranking dot-product or ignore it.

**Filter function:** `eligibility_filter_qs3_preferences(products, user, *, diet_fail_closed=False, format_fail_closed=False) -> {eligible_products, excluded_products}`

Hard-checks format and dietary alignment. **Reason codes:**

| Code | Trigger |
|------|---------|
| `FORMAT_MISMATCH` | User specified format prefs and `product.form_flag` is not in the user's set |
| `FORMAT_UNKNOWN` | User specified format prefs, `product.form_flag is None`, and `format_fail_closed=True` |
| `DIET_<FLAG>` (e.g. `DIET_VEGAN`) | User has a diet restriction the product doesn't satisfy |
| `DIET_FLAGS_UNKNOWN` | User has diet restrictions, `product.dietary_flags` is empty, and `diet_fail_closed=True` |

**Behavioural rules:**
- **Fail-open by default** when product metadata is missing (`format_fail_closed=False`, `diet_fail_closed=False`). The filter only excludes when there's positive evidence of a mismatch. Both can be flipped to fail-closed if data quality improves.
- A product with `no_restrictions_flag` in its dietary flags is treated as **universally compatible** — every user diet check is skipped.

### 3.4 `RS.py` — Result Set / Cards builder

**Purpose:** take a *ranked* list of products (output of phase 2) and shape it into the response payload the frontend's "Guided Results List" page expects (PRD §14.4 + sitemap doc's FMS_R section).

**Dataclasses:**
- `ProductCardData` — pre-render fields for one product card: `product_id`, `product_name`, `trust_score_0_100`, `match_strength_0_100`, `safety_alerts: List[str]`, `evidence_badges: List[str]`, `price_amount`, `price_currency`, `price_per_serving`, `evidence_score_0_100`, `safety_score_0_100`, `price_range_flag`, `availability_flags: Set[str]`, `certifications: Set[str]`.
- `UserPriorities` — the four 1–5 sliders again (parallel to `UserQS3`'s slider fields).
- `ResultCard` — the final shape sent to the UI: trimmed-down version of `ProductCardData` with `price_text`, `price_comparison_text`, and badge/alert arrays capped (5 evidence badges max, 3 safety alerts max).
- `GuidedResultsResponse` — the full response: `priorities_summary`, `best_matches` (top 3), `results` (full sorted list), `sort_applied`, `filters_applied`.

**Functions:**
- `priorities_to_weights(u: UserPriorities) -> {w_safety, w_evidence, w_price, w_brand}` — duplicate of `QS3.qs3_priority_weights`, kept here so this file is self-contained.
- `build_priorities_summary(u)` — produces the `priorities_summary` block including raw sliders, normalized weights, plus a human-friendly bucket label (`very_high` / `high` / `medium` / `low` / `very_low`) per slider.
- `apply_filters(products, *, price_range, availability, certifications)` — post-rank filter step: drop products outside selected price ranges, lacking any selected availability flag, or missing required certifications.
- `sort_products(products, sort_by)` — three sort modes:
  - `"trust_score"` — descending by `trust_score_0_100`, NULLs last
  - `"evidence_strength"` — descending by `evidence_score_0_100`, NULLs last
  - `"price"` — ascending by `price_per_serving` (fallback to `price_amount`)
- `build_guided_results(ranked_products, *, user_priorities, sort_by="trust_score", filter_price_range, filter_availability, filter_certifications) -> GuidedResultsResponse` — orchestrates the four steps: build priorities summary, apply filters, sort, take top-3 as `best_matches`, return everything.

**Note on `to_card`:** the inner converter does the price formatting:
- If `price_per_serving` is set → `"$X.XX per serving"`
- Else if `price_amount` is set → `"$X.XX"`
- Else → `None`

Caps: `evidence_badges[:5]`, `safety_alerts[:3]` per card.

---

## 4. `scripts_q/` — second-pass per-phase rewrites

Cleaner reorganisation by recommendation phase rather than by survey step. **One file per phase.**

### 4.1 `step1.py` — combined eligibility hard filter

**Function:** `eligibility_filter(products, user) -> {eligible_products, excluded_products}`

Folds all the QS2 + QS3 filtering rules into one pass. The filter checks the user's `persona_type`, `medication_classes`, and `dietary_preferences` against per-product flags:

```python
# 1) Life-stage / persona
if user.persona_type == "child"             and not p.allowed_child:        reasons.append("LIFE_STAGE_CHILD")
if user.persona_type == "senior"            and not p.allowed_senior:       reasons.append("LIFE_STAGE_SENIOR")
if (user.persona_type == "pregnant_nursing"
    or user.pregnant_or_nursing is True)    and not p.allowed_pregnancy:    reasons.append("LIFE_STAGE_PREGNANCY")

# 2) Medications
if "none" not in user.medication_classes:
    if "blood_thinners"      in user.medication_classes and p.contra_med_blood_thinners:    reasons.append("MED_BLOOD_THINNERS")
    if "blood_pressure_meds" in user.medication_classes and p.contra_med_blood_pressure:    reasons.append("MED_BLOOD_PRESSURE")
    if "diabetes_meds"       in user.medication_classes and p.contra_med_diabetes:          reasons.append("MED_DIABETES")
    if "antidepressants"     in user.medication_classes and p.contra_med_antidepressants:   reasons.append("MED_ANTIDEPRESSANTS")

# 3) Dietary
if "no_restrictions" not in user.dietary_preferences:
    if "vegan"        in user.dietary_preferences and not p.is_vegan:        reasons.append("DIET_VEGAN")
    if "vegetarian"   in user.dietary_preferences and not p.is_vegetarian:   reasons.append("DIET_VEGETARIAN")
    if "gluten_free"  in user.dietary_preferences and not p.is_gluten_free:  reasons.append("DIET_GLUTEN_FREE")
    if "dairy_free"   in user.dietary_preferences and not p.is_dairy_free:   reasons.append("DIET_DAIRY_FREE")
```

**Output:**
```python
{
  "eligible_products":  [p, ...],
  "excluded_products": [{"product_id": int, "reasons": [str, ...]}, ...]
}
```

**Differences vs the pseudocode version:**
- Uses **boolean attributes** on the product (e.g. `p.allowed_child`, `p.is_vegan`, `p.contra_med_blood_thinners`) instead of `Set[str]` flag containers. This is closer to how denormalised query results would arrive.
- Combines QS2 and QS3 rules into one pass — no separate "phase 1" / "phase 2" split.
- Uses the slightly different sentinel `"no_restrictions"` (no `_flag` suffix). The pseudocode uses `"no_restrictions_flag"`. **Pick one and stick with it.**
- Drops the age-band/year-range checks (`min_age_years` / `max_age_years`) and the sex-restriction checks. These are still needed (PRD §15.1) — the scripts_q version is incomplete on these points and should be cross-referenced with `pseudocode/QS2.py` before lifting.
- Drops the `format_preferences` filter from QS3 entirely. Same caveat — must be added back when wiring up.

### 4.2 `step2.py` — weighted ranking (canonical formula)

This file holds **the canonical ranking formula** for the whole project. PRD §12.3 references this shape directly.

**Helpers:**
- `clamp(x, lo, hi)` — bounds a value into `[lo, hi]`.
- `compute_goal_fit_score(product, primary, secondary) -> float`:
  - +1.0 if `primary` is in `product.best_for_tags`
  - +0.3 per matching `secondary` goal
  - clamped to `[0.0, 1.0]`

**Function:** `rank_products(eligible_products, user) -> List[{product_id, final_rank_score, debug}]`

**The formula:**
```python
# 1. Convert sliders to weights
sE, sV, sB = user.priority_evidence, user.priority_value, user.priority_brand   # 1..5 each
sum_sv = sE + sV + sB
w_evidence = sE / sum_sv
w_value    = sV / sum_sv
w_brand    = sB / sum_sv

# 2. Reserve 0.40 of the total budget for goal fit; split the remaining 0.60
#    proportionally across evidence/value/brand
BASE_W_GOAL = 0.40
remaining   = 1.0 - BASE_W_GOAL              # 0.60
w_goal      = BASE_W_GOAL                    # always 0.40
w_evidence *= remaining
w_value    *= remaining
w_brand    *= remaining

# 3. Per product
trust01     = clamp(p.product_trust_score / 100.0, 0.0, 1.0)
base_score  = (
    w_goal     * goal_fit          +
    w_evidence * p.evidence_score  +
    w_value    * p.value_score     +
    w_brand    * p.brand_score
)

# 4. Soft trust multiplier (the trust "floor"):
#    a low-trust product (trust=0) still gets 70% of its base score;
#    a high-trust product (trust=100) gets 100%.
final_rank_score = base_score * (0.70 + 0.30 * trust01)
final_rank_score = clamp(final_rank_score, 0.0, 1.0)
```

**Then sort** descending by `final_rank_score`.

### Why this formula matters

| Design choice | Why |
|---------------|-----|
| `w_goal = 0.40` is **fixed**, not slider-driven | Goal fit always matters. The user picked a primary goal; ranking can't ignore it. |
| The remaining **0.60** is **split proportionally** by sliders | Sliders are *relative* preferences, not absolute weights. A user with all-5 sliders gets the same balance as all-3 sliders — the relative ratio is what matters. |
| Trust enters **multiplicatively** with a **0.70 floor** | A low-trust product is *demoted*, not blacklisted. The PRD calls this "soft trust floor" — it keeps low-trust products visible rather than disappearing them. |
| `safety_score` is **absent** from the formula | Per PRD §12.3, safety affects strictness in **eligibility** (the hard filter), not ranking. Unsafe products are excluded outright in phase 1; ranking only operates on safe-for-this-user products. |
| Output **bounds 0..1** | Frontend can convert to 0–100 trivially (`* 100`). Debugging is easier with a normalised score. |

The function returns a `debug` block per product with `goal_fit_score`, `evidence_score`, `value_score`, `brand_score`, `trust01`, and the four computed weights. This is for QA only — the frontend reads `final_rank_score` and ignores `debug`.

### 4.3 `step3.py` — explanation-card builder (top-N)

**Helpers:**
- `take_2_to_4(items)`, `take_1_to_3(items)`, `optional_take_1_to_2(items)`, `optional_take_0_to_2(items)` — caps for each bullet section, matching PRD §12.4 acceptance criteria.
- `label(goal: str)` — converts `snake_case` to `Title Case` for display.
- `bucket(score: float)` — maps a 0–1 score to `"High"` / `"Medium"` / `"Low"`.
- `format_money(value)` — USD formatting.
- `top_n(items, n=10)` — slice top N.

**Function:** `build_explanations(ranked_products, user, excluded_products, get_product) -> {header_notes, results}`

**Behaviour:**
- If anything was excluded for safety reasons, prepend `"Filtered for safety based on your answers."` to `header_notes` (matches PRD §12.4 "Filtered for safety" summary requirement).
- For each of the top 10 ranked products, build five bullet sections:

| Section | Cap | Contains |
|---------|-----|----------|
| `fit_reasons` | 2–4 | "Matches your primary goal: {label}" · "Also supports: {matched_secondary, ...}" (only if any) · "Aligned with your priorities (evidence/value/brand)." |
| `safety_summary` | 1–3 | "Pregnancy/nursing checked against product constraints." (if applicable) · "Screened for medication class interactions you selected." (if user has meds) · "Filtered for your dietary preferences." (if user has restrictions) · fallback "No safety flags based on your inputs." |
| `evidence_summary` | 1–3 | "Evidence level: {bucket}" · "Trust score: {n}/100" |
| `value_summary` | 0–2 | "Cost per dose: ${X.XX}" — **only if `user.priority_value >= 4`** |
| `tradeoffs` | 0–2 | "Stronger evidence but higher cost." (if `value_score < 0.4` AND `evidence_score > 0.7`) · "Lower brand reputation vs other options." (if `brand_score < 0.4` AND `user.priority_brand >= 4`) |

**Notes:**
- The function takes a `get_product(product_id) -> Product` callable rather than a product list, decoupling the explanation logic from the data source. In production this becomes a DB lookup.
- All text is in plain English, no claims of guaranteed outcomes. Matches PRD §12.4 explanation rules.
- `value_summary` is **conditional on the slider** — users who don't care about price (slider 1–3) don't see price-related bullets. Smart UX choice; preserves cognitive economy.

---

## 5. End-to-end flow (consolidated view)

```
HUMAN: completes survey wizard
        │
        │  inputs:  persona_type, age_band, biological_sex,
        │            primary_goal, secondary_goals,
        │            pregnant_or_nursing, medication_classes,
        │            dietary_preferences, format_preferences,
        │            priority_safety/evidence/value/brand (1..5)
        ▼
┌──────────────────────────────────────────────────────────────┐
│  PHASE 1 — Eligibility hard filter                           │
│  (pseudocode/QS2.eligibility_filter_qs2_profile +            │
│   pseudocode/QS3.eligibility_filter_qs3_preferences          │
│   OR scripts_q/step1.eligibility_filter)                     │
│                                                              │
│  in:  full product pool                                      │
│  out: eligible_products[], excluded_products[] + reasons     │
│                                                              │
│  Reasons live in {LIFE_STAGE_*, MED_*, SEX_*,                │
│                   AGE_TOO_*, FORMAT_*, DIET_*}               │
└──────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────┐
│  PHASE 2 — Weighted ranking                                  │
│  (scripts_q/step2.rank_products — canonical formula)         │
│                                                              │
│  in:  eligible_products + user                               │
│       (+ priorities_to_weights from QS3 / RS)                │
│  out: ranked_products[] sorted by final_rank_score (0..1)    │
│                                                              │
│  Formula:                                                    │
│   base  = 0.40·goal_fit + w_evidence·evidence                │
│              + w_value·value + w_brand·brand                 │
│   final = base × (0.70 + 0.30·trust/100)                     │
│   clamped to [0, 1]                                          │
└──────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────┐
│  PHASE 3 — Explanation generation                            │
│  (scripts_q/step3.build_explanations OR                      │
│   pseudocode/RS.build_guided_results)                        │
│                                                              │
│  in:  top-10 ranked_products + user + excluded_products      │
│  out: GuidedResultsResponse / explanations payload with      │
│       fit_reasons, safety_summary, evidence_summary,         │
│       value_summary, tradeoffs per product                   │
│       + best_matches (top 3)                                 │
│       + filtered_for_safety summary block                    │
└──────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
                         FRONTEND renders
                  GuidedResultsList / "Proof Report"
```

---

## 6. How this maps to the PRD's API contract

The PRD specifies four endpoints (§14). None of them are implemented yet, but the algorithm files here define what each endpoint will need to call internally:

| PRD endpoint | Internal logic it will call |
|--------------|------------------------------|
| `POST /v1/survey-sessions` | DB insert; no algorithm code involved |
| `PATCH /v1/survey-sessions/{session_id}` | Validation: combine all the per-step `validate_qs1` / `validate_qs2` / `validate_qs3` checks against the relevant step's fields. Returns `422` with the error codes documented in §15 if invalid. |
| `POST /v1/survey-sessions/{session_id}/compute` | Phase 1 eligibility filter → Phase 2 ranking. Returns `recommendation_id`. |
| `GET /v1/recommendations/{recommendation_id}` | Phase 3 explanation generation → JSON payload. **Auth-gate this** — return `401 AUTH_REQUIRED` with a `results_preview` if unauthenticated (PRD §11). |

**The compute endpoint is heavy.** It needs:
- Read all candidate products from `products` + their `_dl` aggregate row from `product_estimation_dl`.
- Call eligibility filter → drop most products.
- Call ranking → compute `final_rank_score` for every survivor.
- Persist the ranked list (probably as a `Recommendation` row with `recommendation_id`, plus the ranked product IDs and scores) so the GET endpoint can fetch it idempotently.
- The explanation generation step (Phase 3) can be *deferred* to the GET — it's display logic, doesn't need to run at compute time.

PRD §17 Scenario 10 (determinism) requires identical results for the same `(session_inputs, dataset_version)` across two compute runs. The ranking formula is purely deterministic, and `dataset_version` snapshots which product data was used — so this comes for free if the algorithm doesn't read mutable state.

---

## 7. Implementation status

| Component | Status |
|-----------|--------|
| Survey input validation rules | Defined in pseudocode (`QS1` / `QS2` / `QS3`); enums slightly out of date vs PRD §15 |
| Phase 1 eligibility filter | Two implementations (per-step in pseudocode, combined in scripts_q); pseudocode is more complete (covers age + sex); scripts_q drops a few checks |
| Phase 2 ranking | Implemented in `scripts_q/step2.py` — canonical formula |
| Phase 3 explanation generation | Implemented in both `RS.py` (response-shaped) and `step3.py` (cards-shaped) |
| Slider-to-weight conversion | Implemented in `QS3.qs3_priority_weights` and duplicated in `RS.priorities_to_weights` |
| **API server** | **Not implemented** — no FastAPI app, no routing, no DB integration |
| **Tests** | **None** |
| **Persistence** | **None** — algorithm functions take in-memory product objects, not DB rows |

---

## 8. Critical implementation notes (when wiring this into a real backend)

1. **The two folders disagree on a few details.** The pseudocode is more complete on filtering (covers age, sex, format prefs); the scripts_q is more complete on ranking math. Lifting either alone is incomplete — pull the strongest bits of each.
2. **Enum drift vs the PRD.** The pseudocode uses `joint_health` / `cognition` / `digestive_health` / `general_wellness`; the PRD uses `joint` / `mental_clarity` / `digestive` and adds `heart` / `bone` / `other`. Reconcile to PRD when implementing.
3. **`safety` slider does NOT enter the ranking dot-product.** The pseudocode's `qs3_priority_weights` returns `w_safety` anyway; the scripts_q ranking ignores it. Per PRD §12.3, safety tunes eligibility *strictness*, not ranking. Drop `w_safety` from the ranking formula or you'll silently include it as a fourth weight (which would be wrong).
4. **Product attributes used by the algorithms differ from the DB schema.** The scripts_q version expects flat booleans (`p.allowed_child`, `p.is_vegan`); the actual DB stores per-row "reason" tables. Either:
   - Materialise these flags into a denormalised view before ranking, or
   - Adapt the algorithm to read from the relational tables directly.
5. **`get_product(product_id)` is a DB lookup in production.** `step3.py` uses a callable; that's the right abstraction — pass in a function that hits the DB lazily so the explanation step doesn't have to load everything upfront.
6. **`final_rank_score` is bounded [0,1] but the frontend probably wants 0–100.** Multiply by 100 at the response boundary or convert in the SQL layer. Don't mix scales.
7. **The "Filtered for safety" header note must trigger only if exclusions happened.** `scripts_q/step3.py` already does this — preserve the behaviour. PRD §12.4 specifies the rule.
8. **Determinism requires that the algorithm reads no mutable state.** Both folders are pure functions, which is correct — keep them that way. If a future change adds randomness, breaking PRD Scenario 10, that's a bug.
9. **`general_wellness` has a special-case rule** noted in `QS1.py` comments but not implemented: "rank mainly by safety_score + evidence_score rather than goal_fit". Either implement the rule when wiring up, or drop the comment so future readers don't think it's already in place.
10. **None of this code runs over a network yet.** The whole backend is a set of pure functions sitting in files. The PRD API endpoints (`/v1/survey-sessions`, `/v1/recommendations/{id}`) require a FastAPI (or similar) server wrapping these — that's the next implementation step.
