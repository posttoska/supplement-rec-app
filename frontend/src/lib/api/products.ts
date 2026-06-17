import { apiGet } from "./client";
import type { ProductListResponse, ProductDetail } from "@/lib/schemas";

export type ListProductsParams = {
  category?: string;
  min_score?: number;
  sort?: "trust_score" | "price" | "evidence_score";
  limit?: number;
  offset?: number;
};

export async function listProducts(
  params: ListProductsParams = {},
): Promise<ProductListResponse> {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.min_score) search.set("min_score", String(params.min_score));
  if (params.sort) search.set("sort", params.sort);
  search.set("limit", String(params.limit ?? 20));
  search.set("offset", String(params.offset ?? 0));

  const res = await apiGet<ProductListResponse>(
    `/v1/products?${search.toString()}`,
  );
  return res.data;
}

export async function getProduct(productId: string): Promise<ProductDetail> {
  const res = await apiGet<ProductDetail>(`/v1/products/${productId}`);
  if (res.status === 404) {
    throw new Error("Product not found");
  }
  return res.data;
}
