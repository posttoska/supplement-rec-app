import { useQuery } from "@tanstack/react-query";
import { fetchRecommendation } from "@/lib/api/recommendations";

export function useRecommendation(id: string | undefined) {
  return useQuery({
    queryKey: ["recommendation", id],
    queryFn: () => fetchRecommendation(id!),
    enabled: !!id,
    retry: false,
  });
}
