import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import type {
  AdminProduct,
  AdminProductListResponse,
  AdminUser,
  AdminUserListResponse,
  CreateProductRequest,
  UpdateProductRequest,
} from "@/lib/schemas";

export class AdminActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminActionError";
  }
}

function extractMessage(data: unknown, fallback: string): string {
  const body = data as {
    detail?: { message?: string };
    error?: { message?: string };
  };
  return body?.detail?.message ?? body?.error?.message ?? fallback;
}

// ----- Users -----

export async function listAdminUsers(): Promise<AdminUserListResponse> {
  const res = await apiGet<AdminUserListResponse>("/v1/admin/users");
  if (res.status >= 400) {
    throw new AdminActionError(extractMessage(res.data, "Could not load users."));
  }
  return res.data;
}

export async function setUserActive(
  userId: string,
  isActive: boolean,
): Promise<AdminUser> {
  const res = await apiPatch<AdminUser>(
    `/v1/admin/users/${encodeURIComponent(userId)}/active`,
    { is_active: isActive },
  );
  if (res.status >= 400) {
    throw new AdminActionError(
      extractMessage(res.data, "Could not update user."),
    );
  }
  return res.data;
}

// ----- Products -----

export async function listAdminProducts(): Promise<AdminProductListResponse> {
  const res = await apiGet<AdminProductListResponse>("/v1/admin/products");
  if (res.status >= 400) {
    throw new AdminActionError(
      extractMessage(res.data, "Could not load products."),
    );
  }
  return res.data;
}

export async function createAdminProduct(
  body: CreateProductRequest,
): Promise<AdminProduct> {
  const res = await apiPost<AdminProduct>("/v1/admin/products", body);
  if (res.status >= 400) {
    throw new AdminActionError(
      extractMessage(res.data, "Could not create product."),
    );
  }
  return res.data;
}

export async function updateAdminProduct(
  productId: number,
  body: UpdateProductRequest,
): Promise<AdminProduct> {
  const res = await apiPatch<AdminProduct>(
    `/v1/admin/products/${productId}`,
    body,
  );
  if (res.status >= 400) {
    throw new AdminActionError(
      extractMessage(res.data, "Could not update product."),
    );
  }
  return res.data;
}

export async function deleteAdminProduct(productId: number): Promise<void> {
  const res = await apiDelete<{ ok: boolean }>(
    `/v1/admin/products/${productId}`,
  );
  if (res.status >= 400) {
    throw new AdminActionError(
      extractMessage(res.data, "Could not delete product."),
    );
  }
}
