import { apiPost } from "./client";
import type { ComputeRequest, ComputeResponse } from "@/lib/schemas";

/**
 * POST /v1/survey-sessions/{id}/compute
 *
 * Triggers the recommendation engine and returns a `recommendation_id` the
 * frontend can then fetch (and which is auth-gated by the API on read).
 */
export async function computeRecommendation(
  sessionId: string,
  req: ComputeRequest = { include_explanations: true },
): Promise<ComputeResponse> {
  const res = await apiPost<ComputeResponse>(
    `/v1/survey-sessions/${sessionId}/compute`,
    req,
  );
  return res.data;
}
