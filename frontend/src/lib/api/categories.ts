import { apiGet } from "./client";
import type {
  CategoryListResponse,
  CategoryWithTopResponse,
} from "@/lib/schemas";

export async function listCategories(): Promise<CategoryListResponse> {
  const res = await apiGet<CategoryListResponse>("/v1/categories");
  return res.data;
}

export class CategoryNotFoundError extends Error {
  constructor(slug: string) {
    super(`Category not found: ${slug}`);
    this.name = "CategoryNotFoundError";
  }
}

export async function getCategory(slug: string): Promise<CategoryWithTopResponse> {
  const res = await apiGet<CategoryWithTopResponse>(
    `/v1/categories/${encodeURIComponent(slug)}`,
  );
  if (res.status === 404) {
    throw new CategoryNotFoundError(slug);
  }
  return res.data;
}
