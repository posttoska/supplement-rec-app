import { z } from "zod";

export const ChangePasswordRequestSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long.")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
      .regex(/[0-9]/, "Password must contain at least one digit."),
    repeat_password: z.string(),
  })
  .refine((d) => d.new_password === d.repeat_password, {
    path: ["repeat_password"],
    message: "Passwords do not match.",
  });

export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const UpdateProfileRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const RecommendationHistoryItemSchema = z.object({
  recommendation_id: z.string(),
  session_id: z.string(),
  dataset_version: z.string(),
  eligible_products_count: z.number().int().nonnegative(),
  excluded_products_count: z.number().int().nonnegative(),
  primary_goal: z.string().nullable().optional(),
  persona_type: z.string().nullable().optional(),
  age_band: z.string().nullable().optional(),
  created_at: z.string(),
});

export type RecommendationHistoryItem = z.infer<typeof RecommendationHistoryItemSchema>;

export const RecommendationHistoryResponseSchema = z.object({
  items: z.array(RecommendationHistoryItemSchema),
});

export type RecommendationHistoryResponse = z.infer<typeof RecommendationHistoryResponseSchema>;
