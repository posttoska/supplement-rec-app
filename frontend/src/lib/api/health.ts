import { apiGet } from "./client";

export type HealthResponse = { status: string; mode?: string };

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await apiGet<HealthResponse>("/health");
  return res.data;
}
