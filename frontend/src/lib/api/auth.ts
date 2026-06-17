import { apiPost } from "./client";
import type { AuthRequest, AuthResponse } from "@/lib/schemas";

export async function signup(req: AuthRequest): Promise<AuthResponse> {
  const res = await apiPost<AuthResponse>("/v1/auth/signup", req);
  if (res.status >= 400) {
    const body = res.data as unknown as { error?: { message?: string } };
    throw new Error(body.error?.message ?? "Signup failed");
  }
  return res.data;
}

export async function login(req: AuthRequest): Promise<AuthResponse> {
  const res = await apiPost<AuthResponse>("/v1/auth/login", req);
  if (res.status >= 400) {
    const body = res.data as unknown as { error?: { message?: string } };
    throw new Error(body.error?.message ?? "Login failed");
  }
  return res.data;
}

export async function logout(): Promise<void> {
  await apiPost("/v1/auth/logout");
}
