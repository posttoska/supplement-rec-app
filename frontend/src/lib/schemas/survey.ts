import { z } from "zod";
import {
  PERSONA_TYPES,
  AGE_BANDS,
  PREGNANCY_STATUSES,
  PREGNANCY_STAGES,
  PRIMARY_GOALS,
  SECONDARY_GOALS,
  MEDICATION_CLASSES,
  DIETARY_PREFERENCES,
  MEDICATION_NONE,
  DIETARY_NO_RESTRICTIONS,
  MAX_SECONDARY_GOALS,
  OTHER_GOAL_MIN_LEN,
  OTHER_GOAL_MAX_LEN,
  SLIDER_MIN,
  SLIDER_MAX,
  ALLOWED_AGE_BANDS,
} from "../constants/enums";

/**
 * Survey wizard schemas. Sources of truth for both:
 *   - the API request bodies (PRD §14.2 PATCH per step)
 *   - the React Hook Form `resolver` validation (Hour 5-8)
 *
 * Cross-field rules from PRD §15.1-15.4 are enforced via `.superRefine()` so
 * each failed rule maps to the right error code from `constants/error-codes.ts`.
 *
 * Each Step{N}PatchSchema has `step: literal(N)` as the discriminator. The
 * Day 2 Pydantic schemas will mirror these shapes exactly.
 */

// --- Atomic field schemas ---

const PersonaTypeSchema = z.enum(PERSONA_TYPES);
const AgeBandSchema = z.enum(AGE_BANDS);
const PregnancyStatusSchema = z.enum(PREGNANCY_STATUSES);
const PregnancyStageSchema = z.enum(PREGNANCY_STAGES);

const PrimaryGoalSchema = z.enum(PRIMARY_GOALS);
const SecondaryGoalSchema = z.enum(SECONDARY_GOALS);

const MedicationClassSchema = z.enum(MEDICATION_CLASSES);
const DietaryPreferenceSchema = z.enum(DIETARY_PREFERENCES);

const SliderSchema = z
  .number({ invalid_type_error: "TYPE_INVALID" })
  .int()
  .min(SLIDER_MIN)
  .max(SLIDER_MAX);

// --- Step 1: persona & age band ---
// PRD §7. Conditional fields:
//   - persona_type=child           → guardian_confirm must be true
//   - persona_type=pregnant_nursing → pregnancy_status AND pregnancy_stage required
//   - age_band must be valid for persona

export const Step1PatchSchema = z
  .object({
    step: z.literal(1),
    persona_type: PersonaTypeSchema,
    age_band: AgeBandSchema,
    guardian_confirm: z.boolean().optional(),
    pregnancy_status: PregnancyStatusSchema.optional(),
    pregnancy_stage: PregnancyStageSchema.optional(),
  })
  .superRefine((data, ctx) => {
    // Age band must be valid for the persona
    const allowed = ALLOWED_AGE_BANDS[data.persona_type];
    if (!allowed.includes(data.age_band)) {
      ctx.addIssue({
        path: ["age_band"],
        code: z.ZodIssueCode.custom,
        message: "ENUM_INVALID",
      });
    }

    // Child persona requires explicit guardian confirmation
    if (data.persona_type === "child" && data.guardian_confirm !== true) {
      ctx.addIssue({
        path: ["guardian_confirm"],
        code: z.ZodIssueCode.custom,
        message: "GUARDIAN_CONFIRM_REQUIRED",
      });
    }

    // Pregnant/nursing requires the two extra fields
    if (data.persona_type === "pregnant_nursing") {
      if (!data.pregnancy_status) {
        ctx.addIssue({
          path: ["pregnancy_status"],
          code: z.ZodIssueCode.custom,
          message: "REQUIRED",
        });
      }
      if (!data.pregnancy_stage) {
        ctx.addIssue({
          path: ["pregnancy_stage"],
          code: z.ZodIssueCode.custom,
          message: "REQUIRED",
        });
      }
    }
  });

export type Step1Patch = z.infer<typeof Step1PatchSchema>;

// --- Step 2: goals ---
// PRD §8. Cross-field rules:
//   - secondary_goals length <= 3
//   - secondary_goals cannot include primary_goal
//   - if primary_goal === "other" → other_goal_text required, 3..80 chars

export const Step2PatchSchema = z
  .object({
    step: z.literal(2),
    primary_goal: PrimaryGoalSchema,
    secondary_goals: z.array(SecondaryGoalSchema).max(MAX_SECONDARY_GOALS),
    other_goal_text: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // Secondary can't repeat primary (only matters if primary isn't "other")
    if (
      data.primary_goal !== "other" &&
      data.secondary_goals.includes(
        data.primary_goal as (typeof SECONDARY_GOALS)[number],
      )
    ) {
      ctx.addIssue({
        path: ["secondary_goals"],
        code: z.ZodIssueCode.custom,
        message: "DUPLICATE_WITH_PRIMARY",
      });
    }

    // Other-goal free text required + length-checked if primary is "other"
    if (data.primary_goal === "other") {
      const text = data.other_goal_text?.trim() ?? "";
      if (text.length === 0) {
        ctx.addIssue({
          path: ["other_goal_text"],
          code: z.ZodIssueCode.custom,
          message: "REQUIRED",
        });
      } else if (text.length < OTHER_GOAL_MIN_LEN || text.length > OTHER_GOAL_MAX_LEN) {
        ctx.addIssue({
          path: ["other_goal_text"],
          code: z.ZodIssueCode.custom,
          message: "TEXT_LENGTH_OUT_OF_RANGE",
        });
      }
    }
  });

export type Step2Patch = z.infer<typeof Step2PatchSchema>;

// --- Step 3: safety & dietary ---
// PRD §9. Mutex sentinels:
//   - if medication_classes includes "none"          → "none" must be the only entry
//   - if dietary_preferences includes "no_restrictions" → same

export const Step3PatchSchema = z
  .object({
    step: z.literal(3),
    pregnant_or_nursing: z.boolean(),
    medication_classes: z.array(MedicationClassSchema).nonempty({
      message: "REQUIRED",
    }),
    dietary_preferences: z.array(DietaryPreferenceSchema).nonempty({
      message: "REQUIRED",
    }),
  })
  .superRefine((data, ctx) => {
    if (
      data.medication_classes.includes(MEDICATION_NONE) &&
      data.medication_classes.length > 1
    ) {
      ctx.addIssue({
        path: ["medication_classes"],
        code: z.ZodIssueCode.custom,
        message: "MUTEX_VIOLATION",
      });
    }

    if (
      data.dietary_preferences.includes(DIETARY_NO_RESTRICTIONS) &&
      data.dietary_preferences.length > 1
    ) {
      ctx.addIssue({
        path: ["dietary_preferences"],
        code: z.ZodIssueCode.custom,
        message: "MUTEX_VIOLATION",
      });
    }
  });

export type Step3Patch = z.infer<typeof Step3PatchSchema>;

// --- Step 4: priorities sliders ---
// PRD §10. Four 1-5 integers; safety affects eligibility, the rest affect ranking.

export const Step4PatchSchema = z.object({
  step: z.literal(4),
  priority_safety: SliderSchema,
  priority_evidence: SliderSchema,
  priority_value: SliderSchema,
  priority_brand: SliderSchema,
});

export type Step4Patch = z.infer<typeof Step4PatchSchema>;

// --- Discriminated union (for tools that need to validate "any step") ---

export const AnyStepPatchSchema = z.discriminatedUnion("step", [
  z.object({
    step: z.literal(1),
    persona_type: PersonaTypeSchema,
    age_band: AgeBandSchema,
    guardian_confirm: z.boolean().optional(),
    pregnancy_status: PregnancyStatusSchema.optional(),
    pregnancy_stage: PregnancyStageSchema.optional(),
  }),
  z.object({
    step: z.literal(2),
    primary_goal: PrimaryGoalSchema,
    secondary_goals: z.array(SecondaryGoalSchema).max(MAX_SECONDARY_GOALS),
    other_goal_text: z.string().optional(),
  }),
  z.object({
    step: z.literal(3),
    pregnant_or_nursing: z.boolean(),
    medication_classes: z.array(MedicationClassSchema).min(1),
    dietary_preferences: z.array(DietaryPreferenceSchema).min(1),
  }),
  z.object({
    step: z.literal(4),
    priority_safety: SliderSchema,
    priority_evidence: SliderSchema,
    priority_value: SliderSchema,
    priority_brand: SliderSchema,
  }),
]);

export type AnyStepPatch = z.infer<typeof AnyStepPatchSchema>;

// --- Create-session request / response (PRD §14.1) ---

export const CreateSessionRequestSchema = z.object({
  entry_point: z.string().min(1),
  locale: z.string().optional(),
  timezone: z.string().optional(),
});

export type CreateSessionRequest = z.infer<typeof CreateSessionRequestSchema>;

export const SurveySessionSchema = z.object({
  session_id: z.string(),
  step: z.number().int().min(1).max(4),
  persona_type: PersonaTypeSchema.optional(),
  age_band: AgeBandSchema.optional(),
  guardian_confirm: z.boolean().optional(),
  pregnancy_status: PregnancyStatusSchema.optional(),
  pregnancy_stage: PregnancyStageSchema.optional(),
  primary_goal: PrimaryGoalSchema.optional(),
  secondary_goals: z.array(SecondaryGoalSchema).optional(),
  other_goal_text: z.string().optional(),
  pregnant_or_nursing: z.boolean().optional(),
  medication_classes: z.array(MedicationClassSchema).optional(),
  dietary_preferences: z.array(DietaryPreferenceSchema).optional(),
  priority_safety: SliderSchema.optional(),
  priority_evidence: SliderSchema.optional(),
  priority_value: SliderSchema.optional(),
  priority_brand: SliderSchema.optional(),
  locale: z.string().optional(),
  timezone: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type SurveySession = z.infer<typeof SurveySessionSchema>;

export const CreateSessionResponseSchema = z.object({
  session: SurveySessionSchema,
});

export type CreateSessionResponse = z.infer<typeof CreateSessionResponseSchema>;

export const PatchSessionResponseSchema = z.object({
  session: SurveySessionSchema,
  validation: z.object({
    is_valid: z.literal(true),
    errors: z.array(z.never()).length(0),
  }),
});

export type PatchSessionResponse = z.infer<typeof PatchSessionResponseSchema>;
