import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "@/lib/api/health";
import { USE_MOCKS } from "@/lib/env";

/**
 * Dev-only floating indicator showing whether the API is responding.
 * Hidden once mocks are disabled and we're on a real backend.
 */
export function ApiHealthBadge() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    refetchInterval: 30_000,
  });

  if (!USE_MOCKS) return null;

  const status = isLoading
    ? "checking…"
    : isError
      ? "down"
      : (data?.status ?? "?");

  const color = isError
    ? "bg-red-100 text-red-800 ring-red-200"
    : status === "healthy"
      ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
      : "bg-amber-100 text-amber-800 ring-amber-200";

  return (
    <div
      className={`fixed right-3 bottom-20 z-40 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 shadow-sm md:bottom-3 ${color}`}
      title="MSW mock interception status — dev only"
    >
      API · {status}
      {data?.mode === "mock" ? " (mock)" : ""}
    </div>
  );
}
