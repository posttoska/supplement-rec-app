import { apiGet } from "./client";
import type { RecommendationResponse, ResultsPreview } from "@/lib/schemas";

/**
 * Discriminated result for GET /v1/recommendations/{id}.
 *
 *   - `ok`            — 200, full payload
 *   - `auth_required` — 401, has only the small results_preview payload (used
 *                       to populate the auth gate's "you have results waiting"
 *                       chip)
 *
 * Anything else (404, 5xx) is thrown so React Query treats it as an error.
 */
export type RecommendationResult =
  | { kind: "ok"; data: RecommendationResponse }
  | { kind: "auth_required"; preview: ResultsPreview };

type GatedAuthBody = {
  error: { code: string; message: string };
  results_preview: ResultsPreview;
};

export async function fetchRecommendation(id: string): Promise<RecommendationResult> {
  const res = await apiGet<unknown>(`/v1/recommendations/${id}`);

  if (res.status === 401) {
    const body = res.data as GatedAuthBody;
    return { kind: "auth_required", preview: body.results_preview };
  }

  if (res.status >= 200 && res.status < 300) {
    return { kind: "ok", data: res.data as RecommendationResponse };
  }

  const body = res.data as { error?: { code?: string; message?: string } };
  throw new Error(
    body.error?.message ?? `Failed to fetch recommendation (${res.status})`,
  );
}
