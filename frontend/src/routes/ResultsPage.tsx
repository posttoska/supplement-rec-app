import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, Info } from "lucide-react";

import { useRecommendation } from "@/lib/hooks/useRecommendation";
import { Button } from "@/components/ui/Button";
import { PrioritiesSummary } from "@/components/results/PrioritiesSummary";
import { FilteredForSafety } from "@/components/results/FilteredForSafety";
import { BestMatches } from "@/components/results/BestMatches";
import { ResultsList } from "@/components/results/ResultsList";

export default function ResultsPage() {
  const navigate = useNavigate();
  const { recommendationId } = useParams<{ recommendationId: string }>();
  const { data, isLoading, isError, error } = useRecommendation(recommendationId);

  // 401 → bounce to the auth gate with preview params.
  useEffect(() => {
    if (data?.kind !== "auth_required" || !recommendationId) return;
    const params = new URLSearchParams({
      return: `/results/${recommendationId}`,
      preview_goal: data.preview.primary_goal,
      preview_count: String(data.preview.eligible_products_count),
    });
    navigate(`/auth/gate?${params.toString()}`, { replace: true });
  }, [data, navigate, recommendationId]);

  // Loading state — including the brief window between data arrival and the
  // auth-gate redirect firing.
  if (isLoading || data?.kind === "auth_required") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <Skeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center sm:px-6">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold text-slate-900">
          We couldn't load your results
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {error instanceof Error ? error.message : "Something went wrong."}
        </p>
        <Button className="mt-6" onClick={() => navigate("/survey/step1")}>
          Restart the survey
        </Button>
      </div>
    );
  }

  if (data?.kind !== "ok") {
    // Shouldn't happen — fall through with a friendly retry.
    return null;
  }

  const rec = data.data;
  const top3 = rec.ranked_products.slice(0, 3);
  const rest = rec.ranked_products.slice(3);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <header>
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium tracking-wide text-emerald-800 uppercase">
          Personalised for you
        </span>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900 sm:text-4xl">
          Your recommendations
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {rec.ranked_products.length}{" "}
          {rec.ranked_products.length === 1 ? "match" : "matches"} ·{" "}
          <span className="font-mono">{rec.metadata.dataset_version}</span>
        </p>
      </header>

      <div className="mt-6 space-y-6">
        <PrioritiesSummary profile={rec.user_profile} />
        <FilteredForSafety filtered={rec.filtered_for_safety} />
        <BestMatches products={top3} />
        {rest.length > 0 && <ResultsList products={rest} />}
      </div>

      {/* Disclaimer (PRD §19.1) */}
      <aside className="mt-10 flex items-start gap-2 rounded-md bg-slate-100 p-4 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          Recommendations are informational and not medical advice. Always talk
          to your healthcare provider before starting a new supplement.
        </p>
      </aside>

      {/* Adjust button */}
      <div className="mt-6 text-center">
        <Button variant="secondary" onClick={() => navigate("/survey/step4")}>
          Adjust my priorities
        </Button>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-1/3 animate-pulse rounded bg-slate-200" />
      <div className="h-32 w-full animate-pulse rounded-xl bg-slate-200" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
