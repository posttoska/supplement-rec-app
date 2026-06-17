/**
 * Exclusion reason codes returned by the recommendation engine's eligibility
 * filter (Phase 1).
 *
 * PRD §12.2 lists the canonical set. The legacy `scripts_q/step1.py` and
 * `pseudocode/QS2.py` / `QS3.py` generate these codes; the backend_itself_plan
 * production engine will too.
 *
 * The frontend uses these to render the "Filtered for safety" summary on the
 * results page — see PRD §14.4 response shape `filtered_for_safety.top_reasons`.
 */

export const REASON_CODES = [
  // Life stage / persona
  "LIFE_STAGE_CHILD",
  "LIFE_STAGE_SENIOR",
  "LIFE_STAGE_PREGNANCY",

  // Age
  "AGE_TOO_YOUNG",
  "AGE_TOO_OLD",

  // Medication classes
  "MED_BLOOD_THINNERS",
  "MED_BLOOD_PRESSURE",
  "MED_DIABETES",
  "MED_ANTIDEPRESSANTS",

  // Dietary
  "DIET_VEGAN",
  "DIET_VEGETARIAN",
  "DIET_GLUTEN_FREE",
  "DIET_DAIRY_FREE",

  // Sex restrictions
  "SEX_REQUIRED_FOR_SEX_SPECIFIC_PRODUCT",
  "SEX_FEMALE_ONLY",
  "SEX_MALE_ONLY",
  "SEX_NOT_FOR_FEMALE",
  "SEX_NOT_FOR_MALE",

  // Format
  "FORMAT_MISMATCH",
] as const;

export type ReasonCode = (typeof REASON_CODES)[number];

/**
 * Plain-English human-readable label for each reason code. Used in the
 * "Filtered for safety" summary block.
 */
export const REASON_LABELS: Record<ReasonCode, string> = {
  LIFE_STAGE_CHILD: "Not suitable for children",
  LIFE_STAGE_SENIOR: "Not suitable for older adults",
  LIFE_STAGE_PREGNANCY: "Not suitable during pregnancy / nursing",
  AGE_TOO_YOUNG: "Minimum age requirement",
  AGE_TOO_OLD: "Maximum age requirement",
  MED_BLOOD_THINNERS: "Interacts with blood thinners",
  MED_BLOOD_PRESSURE: "Interacts with blood pressure medication",
  MED_DIABETES: "Interacts with diabetes medication",
  MED_ANTIDEPRESSANTS: "Interacts with antidepressants",
  DIET_VEGAN: "Not vegan",
  DIET_VEGETARIAN: "Not vegetarian",
  DIET_GLUTEN_FREE: "Contains gluten",
  DIET_DAIRY_FREE: "Contains dairy",
  SEX_REQUIRED_FOR_SEX_SPECIFIC_PRODUCT: "Requires biological sex info",
  SEX_FEMALE_ONLY: "For women only",
  SEX_MALE_ONLY: "For men only",
  SEX_NOT_FOR_FEMALE: "Not recommended for women",
  SEX_NOT_FOR_MALE: "Not recommended for men",
  FORMAT_MISMATCH: "Wrong form factor",
};

export function labelFor(code: ReasonCode, fallback?: string): string {
  return REASON_LABELS[code] ?? fallback ?? code;
}
