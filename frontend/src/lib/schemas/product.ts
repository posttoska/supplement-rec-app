import { z } from "zod";
import { FORMAT_FLAGS } from "../constants/enums";

/**
 * Product schemas — catalog browse + product detail endpoints.
 *
 * api_plan §5.6: GET /v1/products, GET /v1/products/{id}, GET /v1/categories.
 */

const FormatFlagSchema = z.enum(FORMAT_FLAGS);

/**
 * Compact shape rendered in grids (Browse list, Results list, Categories overview).
 */
export const ProductSummarySchema = z.object({
  product_id: z.number().int().nonnegative(),
  product_name: z.string(),
  brand_id: z.number().int().nonnegative(),
  brand_name: z.string().optional(),
  category_primary_flag: z.string().nullable().optional(),
  category_sub_flag: z.string().nullable().optional(),
  form_flag: FormatFlagSchema.nullable().optional(),
  rating_score: z.number().int().min(0).max(100).nullable().optional(),
  safety_score: z.number().int().min(0).max(100).nullable().optional(),
  evidence_score: z.number().int().min(0).max(100).nullable().optional(),
  value_score: z.number().int().min(0).max(100).nullable().optional(),
  trust_score: z.number().int().min(0).max(100).nullable().optional(),
  price_per_serving: z.number().nullable().optional(),
});

export type ProductSummary = z.infer<typeof ProductSummarySchema>;

/**
 * Catalog browse response — list + total count for pagination.
 */
export const ProductListResponseSchema = z.object({
  items: z.array(ProductSummarySchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
});

export type ProductListResponse = z.infer<typeof ProductListResponseSchema>;

/**
 * Full product detail rendered on /products/:id. Fields are intentionally loose
 * for v0.5 — we'll tighten as the Product Detail page is built out.
 */
export const ProductDetailSchema = z.object({
  product_id: z.number().int().nonnegative(),
  product_name: z.string(),
  brand_id: z.number().int().nonnegative(),
  brand_name: z.string().optional(),
  description: z.string().nullable().optional(),
  product_url: z.string().url().nullable().optional(),
  category_primary_flag: z.string().nullable().optional(),
  category_sub_flag: z.string().nullable().optional(),
  form_flag: FormatFlagSchema.nullable().optional(),
  min_age_years: z.number().int().nullable().optional(),
  max_age_years: z.number().int().nullable().optional(),

  // Derived layer scores (the four headline numbers)
  rating_score: z.number().int().min(0).max(100).nullable().optional(),
  safety_score: z.number().int().min(0).max(100).nullable().optional(),
  evidence_score: z.number().int().min(0).max(100).nullable().optional(),
  value_score: z.number().int().min(0).max(100).nullable().optional(),
  trust_score: z.number().int().min(0).max(100).nullable().optional(),

  // Loose-typed extras for Hour 11 — refined later as the panels are built.
  ingredients: z.array(z.unknown()).optional(),
  evidence_items: z.array(z.unknown()).optional(),
  certifications: z.array(z.unknown()).optional(),
  warnings: z.array(z.unknown()).optional(),
});

export type ProductDetail = z.infer<typeof ProductDetailSchema>;

/**
 * Category overview entry. Used on /categories.
 */
export const CategorySummarySchema = z.object({
  slug: z.string(),
  label: z.string(),
  product_count: z.number().int().nonnegative(),
  average_trust_score: z.number().min(0).max(100).nullable().optional(),
});

export type CategorySummary = z.infer<typeof CategorySummarySchema>;

export const CategoryListResponseSchema = z.object({
  items: z.array(CategorySummarySchema),
});

export type CategoryListResponse = z.infer<typeof CategoryListResponseSchema>;

/**
 * Single-category detail response — used on /categories/:slug.
 */
export const CategoryWithTopResponseSchema = z.object({
  category: CategorySummarySchema,
  top_products: z.array(ProductSummarySchema),
});

export type CategoryWithTopResponse = z.infer<typeof CategoryWithTopResponseSchema>;
