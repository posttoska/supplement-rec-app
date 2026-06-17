/**
 * Allowed-value enums shared between zod schemas and UI dropdowns.
 *
 * IMPORTANT: these are the single source of truth on the frontend. The Day 2
 * backend Pydantic schemas must mirror this exact set of strings. Adding a
 * value here without updating the API will cause 422 validation errors.
 *
 * See PRD §13-15 for the canonical lists.
 */

// --- Step 1: persona & age ---

export const PERSONA_TYPES = ["self", "child", "senior", "pregnant_nursing"] as const;
export type PersonaType = (typeof PERSONA_TYPES)[number];

/** All possible age bands — the subset allowed per persona is enforced by ALLOWED_AGE_BANDS. */
export const AGE_BANDS = [
  "0_2",
  "3_6",
  "7_12",
  "13_17",
  "18_30",
  "31_50",
  "51_70",
  "65_70",
  "70_plus",
] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

/** Which age bands are allowed for each persona — PRD §7.3. */
export const ALLOWED_AGE_BANDS: Record<PersonaType, readonly AgeBand[]> = {
  self: ["18_30", "31_50", "51_70", "70_plus"],
  child: ["0_2", "3_6", "7_12", "13_17"],
  senior: ["65_70", "70_plus"],
  pregnant_nursing: ["18_30", "31_50", "51_70", "70_plus"],
};

export const PREGNANCY_STATUSES = ["pregnant", "nursing", "both"] as const;
export type PregnancyStatus = (typeof PREGNANCY_STATUSES)[number];

export const PREGNANCY_STAGES = [
  "trimester_1",
  "trimester_2",
  "trimester_3",
  "postpartum",
] as const;
export type PregnancyStage = (typeof PREGNANCY_STAGES)[number];

// --- Step 2: goals ---

export const PRIMARY_GOALS = [
  "sleep",
  "energy",
  "joint",
  "immune",
  "mental_clarity",
  "heart",
  "bone",
  "digestive",
  "other",
] as const;
export type PrimaryGoal = (typeof PRIMARY_GOALS)[number];

/** Goals available as *secondary* — same list minus "other". PRD §8.2.
 *  Kept as a literal tuple (not derived via filter) so zod can infer the union. */
export const SECONDARY_GOALS = [
  "sleep",
  "energy",
  "joint",
  "immune",
  "mental_clarity",
  "heart",
  "bone",
  "digestive",
] as const;
export type SecondaryGoal = (typeof SECONDARY_GOALS)[number];

export const MAX_SECONDARY_GOALS = 3;
export const OTHER_GOAL_MIN_LEN = 3;
export const OTHER_GOAL_MAX_LEN = 80;

// --- Step 3: safety & dietary ---

export const MEDICATION_CLASSES = [
  "blood_thinners",
  "blood_pressure_meds",
  "diabetes_meds",
  "antidepressants",
  "none",
] as const;
export type MedicationClass = (typeof MEDICATION_CLASSES)[number];

export const DIETARY_PREFERENCES = [
  "vegan",
  "vegetarian",
  "gluten_free",
  "dairy_free",
  "no_restrictions",
] as const;
export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number];

/** Sentinel that excludes all other selections in the medication multi-select. */
export const MEDICATION_NONE: MedicationClass = "none";

/** Sentinel that excludes all other selections in the dietary multi-select. */
export const DIETARY_NO_RESTRICTIONS: DietaryPreference = "no_restrictions";

// --- Step 4: priority sliders ---

export const SLIDER_MIN = 1;
export const SLIDER_MAX = 5;

// --- Product form (used in catalog browse + product detail) ---

export const FORMAT_FLAGS = [
  "capsules",
  "tablets",
  "powder",
  "liquid",
  "gummy",
  "other",
] as const;
export type FormatFlag = (typeof FORMAT_FLAGS)[number];

// --- Helpers ---

export function isAgeBandValidForPersona(persona: PersonaType, band: AgeBand): boolean {
  return ALLOWED_AGE_BANDS[persona].includes(band);
}
