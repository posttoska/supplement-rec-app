import { z } from "zod";

/**
 * Auth schemas. PRD §14.5 + api_plan §5.5.
 *
 * Both /v1/auth/signup and /v1/auth/login share the request shape.
 */

export const AuthRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export type AuthRequest = z.infer<typeof AuthRequestSchema>;

/**
 * Stricter signup-only schema. Matches PPS L1:
 *   - email up to 128 chars, required
 *   - password 8-128 chars with at least one uppercase letter and one digit
 *   - repeat_password must match password
 */
export const SignupRequestSchema = z
  .object({
    email: z
      .string()
      .email("Please enter a valid email address.")
      .max(128, "Email is too long."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long.")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
      .regex(/[0-9]/, "Password must contain at least one digit."),
    repeat_password: z.string(),
  })
  .refine((d) => d.password === d.repeat_password, {
    path: ["repeat_password"],
    message: "Passwords do not match.",
  });

export type SignupRequest = z.infer<typeof SignupRequestSchema>;

export const AuthUserSchema = z.object({
  user_id: z.string(),
  email: z.string().email(),
  is_admin: z.boolean().optional().default(false),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthResponseSchema = z.object({
  access_token: z.string().min(1),
  user: AuthUserSchema,
});

export type AuthResponse = z.infer<typeof AuthResponseSchema>;
