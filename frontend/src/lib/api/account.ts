import { apiGet, apiPatch, apiPost } from "./client";
import type {
  AuthUser,
  RecommendationHistoryResponse,
  UpdateProfileRequest,
} from "@/lib/schemas";

export class ChangePasswordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChangePasswordError";
  }
}

export class UpdateProfileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UpdateProfileError";
  }
}

export async function getMe(): Promise<AuthUser> {
  const res = await apiGet<AuthUser>("/v1/auth/me");
  if (res.status >= 400) {
    throw new Error("Could not load profile.");
  }
  return res.data;
}

export async function updateMyEmail(req: UpdateProfileRequest): Promise<AuthUser> {
  const res = await apiPatch<AuthUser>("/v1/auth/me", req);
  if (res.status >= 400) {
    const body = res.data as unknown as { detail?: { message?: string }; error?: { message?: string } };
    const message = body.detail?.message ?? body.error?.message ?? "Could not update email.";
    throw new UpdateProfileError(message);
  }
  return res.data;
}

export async function changeMyPassword(req: {
  current_password: string;
  new_password: string;
}): Promise<void> {
  const res = await apiPost<{ ok: boolean }>("/v1/auth/change-password", req);
  if (res.status >= 400) {
    const body = res.data as unknown as { detail?: { message?: string }; error?: { message?: string } };
    const message = body.detail?.message ?? body.error?.message ?? "Could not change password.";
    throw new ChangePasswordError(message);
  }
}

export async function listMyRecommendations(): Promise<RecommendationHistoryResponse> {
  const res = await apiGet<RecommendationHistoryResponse>("/v1/recommendations");
  if (res.status >= 400) {
    throw new Error("Could not load recommendation history.");
  }
  return res.data;
}
