import { z } from "zod";
import { FORMAT_FLAGS } from "../constants/enums";

const FormatFlagSchema = z.enum(FORMAT_FLAGS);

export const AdminUserSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  created_at: z.string(),
  is_active: z.boolean(),
  is_admin: z.boolean(),
  recommendations_count: z.number().int().nonnegative().default(0),
});
export type AdminUser = z.infer<typeof AdminUserSchema>;

export const AdminUserListResponseSchema = z.object({
  items: z.array(AdminUserSchema),
});
export type AdminUserListResponse = z.infer<typeof AdminUserListResponseSchema>;

export const AdminProductSchema = z.object({
  product_id: z.number().int().nonnegative(),
  product_name: z.string(),
  brand_id: z.number().int().nullable().optional(),
  brand_name: z.string().nullable().optional(),
  product_url: z.string().nullable().optional(),
  category_primary_flag: z.string().nullable().optional(),
  form_flag: FormatFlagSchema.nullable().optional(),
  min_age_years: z.number().int().nullable().optional(),
  max_age_years: z.number().int().nullable().optional(),
  trust_score: z.number().int().nullable().optional(),
  rating_score: z.number().int().nullable().optional(),
  created_at: z.string().nullable().optional(),
});
export type AdminProduct = z.infer<typeof AdminProductSchema>;

export const AdminProductListResponseSchema = z.object({
  items: z.array(AdminProductSchema),
});
export type AdminProductListResponse = z.infer<typeof AdminProductListResponseSchema>;

export const CreateProductRequestSchema = z.object({
  product_name: z.string().min(1, "Required.").max(200),
  brand_name: z.string().min(1, "Required.").max(200),
  product_url: z.string().url("Must be a valid URL.").max(2048),
  category_primary_flag: z.string().optional().nullable(),
  form_flag: FormatFlagSchema.optional().nullable(),
  min_age_years: z
    .number({ invalid_type_error: "Must be a number." })
    .int()
    .min(0)
    .max(120)
    .optional()
    .nullable(),
  max_age_years: z
    .number({ invalid_type_error: "Must be a number." })
    .int()
    .min(0)
    .max(120)
    .optional()
    .nullable(),
});
export type CreateProductRequest = z.infer<typeof CreateProductRequestSchema>;

export const UpdateProductRequestSchema = CreateProductRequestSchema.partial();
export type UpdateProductRequest = z.infer<typeof UpdateProductRequestSchema>;
