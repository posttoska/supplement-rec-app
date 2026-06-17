import { useMutation } from "@tanstack/react-query";
import { computeRecommendation } from "@/lib/api/compute";

/**
 * Mutation hook to call the compute endpoint. The mutationFn returns the
 * `recommendation_id` for downstream navigation.
 */
export function useCompute(sessionId: string | null) {
  return useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error("No active survey session");
      return computeRecommendation(sessionId);
    },
  });
}
