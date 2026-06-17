import { z } from "zod";
import { ERROR_CODES } from "../constants/error-codes";

/**
 * The single, consistent error envelope every API error response uses. Matches
 * api_plan §7.
 */

const ErrorCodeSchema = z.enum(ERROR_CODES);

export const ApiErrorSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),
  }),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;

/**
 * Field-level validation error — one entry per failed field on a 422.
 * PRD §15 + §18.
 */
export const ValidationErrorEntrySchema = z.object({
  field: z.string(),
  code: ErrorCodeSchema,
  message: z.string(),
});

export type ValidationErrorEntry = z.infer<typeof ValidationErrorEntrySchema>;

/**
 * 422 envelope. The optional top-level `session_id` is present for
 * PATCH /v1/survey-sessions/{id} per PRD §14.2.
 */
export const ValidationErrorSchema = z.object({
  session_id: z.string().optional(),
  validation: z.object({
    is_valid: z.literal(false),
    errors: z.array(ValidationErrorEntrySchema),
  }),
});

export type ValidationError = z.infer<typeof ValidationErrorSchema>;

/**
 * Successful validation envelope returned alongside a PATCH 200 — PRD §14.2.
 */
export const ValidationOkSchema = z.object({
  is_valid: z.literal(true),
  errors: z.array(z.never()).length(0),
});

export type ValidationOk = z.infer<typeof ValidationOkSchema>;
