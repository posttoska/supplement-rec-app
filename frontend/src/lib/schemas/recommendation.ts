import { z } from "zod";
import { REASON_CODES } from "../constants/reason-codes";
import {
  PERSONA_TYPES,
  AGE_BANDS,
  PRIMARY_GOALS,
  SECONDARY_GOALS,
  MEDICATION_CLASSES,
  DIETARY_PREFERENCES,
} from "../constants/enums";

/**
 * Compute + recommendation schemas.
 *
 * api_plan §5.3 — POST /v1/survey-sessions/{id}/compute
 * api_plan §5.4 — GET  /v1/recommendations/{id}
 * PRD §14.3-14.4 for the canonical example payloads.
 */

const ReasonCodeSchema = z.enum(REASON_CODES);

// --- Compute (POST .../compute) ---

export const ComputeRequestSchema = z.object({
  include_explanations: z.boolean().default(true),
});

export type ComputeRequest = z.infer<typeof ComputeRequestSchema>;

export const ExclusionReasonCountSchema = z.object({
  reason: ReasonCodeSchema,
  count: z.number().int().nonnegative(),
});

export type ExclusionReasonCount = z.infer<typeof ExclusionReasonCountSchema>;

export const ComputeResponseSchema = z.object({
  recommendation: z.object({
    recommendation_id: z.string(),
    session_id: z.string(),
    dataset_version: z.string(),
    eligible_products_count: z.number().int().nonnegative(),
    excluded_products_count: z.number().int().nonnegative(),
    exclusion_reason_counts: z.record(ReasonCodeSchema, z.number().int().nonnegative()),
    created_at: z.string(),
  }),
});

export type ComputeResponse = z.infer<typeof ComputeResponseSchema>;

// --- GET /v1/recommendations/{id} (authenticated 200) ---

/**
 * Echoed survey snapshot included in the recommendation response, per
 * PRD §14.4. Same shape regardless of which user took the survey.
 */
const UserProfileSchema = z.object({
  persona_type: z.enum(PERSONA_TYPES),
  age_band: z.enum(AGE_BANDS),
  primary_goal: z.enum(PRIMARY_GOALS),
  secondary_goals: z.array(z.enum(SECONDARY_GOALS)),
  pregnant_or_nursing: z.boolean(),
  medication_classes: z.array(z.enum(MEDICATION_CLASSES)),
  dietary_preferences: z.array(z.enum(DIETARY_PREFERENCES)),
  priorities: z.object({
    safety: z.number().int().min(1).max(5),
    evidence: z.number().int().min(1).max(5),
    value: z.number().int().min(1).max(5),
    brand: z.number().int().min(1).max(5),
  }),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

/**
 * One product row on the results page.
 * PRD §13.3 + §14.4. Caps per section come from PRD §12.4.
 */
export const RankedProductSchema = z.object({
  product_id: z.union([z.string(), z.number()]),
  product_name: z.string(),
  product_trust_score: z.number().int().min(0).max(100),
  final_rank_score: z.number().min(0).max(1),
  fit_for_primary_goal: z.boolean(),
  fit_reasons: z.array(z.string()).min(2).max(4),
  safety_summary: z.array(z.string()).min(1).max(3),
  evidence_summary: z.array(z.string()).min(1).max(3),
  value_summary: z.array(z.string()).max(2).optional(),
  tradeoffs: z.array(z.string()).max(2).optional(),
});

export type RankedProduct = z.infer<typeof RankedProductSchema>;

export const FilteredForSafetySchema = z.object({
  excluded_products_count: z.number().int().nonnegative(),
  top_reasons: z.array(ExclusionReasonCountSchema),
});

export type FilteredForSafety = z.infer<typeof FilteredForSafetySchema>;

export const RecommendationResponseSchema = z.object({
  recommendation_id: z.string(),
  user_profile: UserProfileSchema,
  ranked_products: z.array(RankedProductSchema),
  filtered_for_safety: FilteredForSafetySchema,
  metadata: z.object({
    generated_at: z.string(),
    dataset_version: z.string(),
  }),
});

export type RecommendationResponse = z.infer<typeof RecommendationResponseSchema>;

// --- GET /v1/recommendations/{id} (401 gated) ---

/**
 * Tiny preview payload sent alongside a 401 so the auth gate can show
 * "you have results waiting" — api_plan §5.4.
 */
export const ResultsPreviewSchema = z.object({
  primary_goal: z.enum(PRIMARY_GOALS),
  eligible_products_count: z.number().int().nonnegative(),
});

export type ResultsPreview = z.infer<typeof ResultsPreviewSchema>;

export const GatedAuthRequiredSchema = z.object({
  error: z.object({
    code: z.literal("AUTH_REQUIRED"),
    message: z.string(),
  }),
  results_preview: ResultsPreviewSchema,
});

export type GatedAuthRequired = z.infer<typeof GatedAuthRequiredSchema>;
