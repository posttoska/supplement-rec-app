import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Sparkles, AlertCircle } from "lucide-react";

import { useSurveyOutlet } from "@/components/survey/SurveyShell";
import { computeRecommendation } from "@/lib/api/compute";
import { Button } from "@/components/ui/Button";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; recommendationId: string }
  | { kind: "error"; message: string };

/**
 * Loading screen after Step 4 submits. Fires the compute call once on mount
 * via direct fetch (no useMutation indirection) and navigates to /results/{id}
 * on success.
 */
export default function SurveyCompute() {
  const navigate = useNavigate();
  const { sessionId } = useSurveyOutlet();
  const [state, setState] = useState<State>({ kind: "idle" });
  const fired = useRef(false);

  // Fire compute exactly once on mount.
  // No cleanup-based cancellation here: React 19 StrictMode's intentional
  // double-effect simulates an unmount+remount, but refs PERSIST. If the
  // cleanup blocks setState, the second invocation skips (via fired guard)
  // and the result is dropped forever. Cleaner to just let it resolve.
  useEffect(() => {
    if (fired.current || !sessionId) return;
    fired.current = true;
    setState({ kind: "loading" });

    (async () => {
      try {
        const result = await computeRecommendation(sessionId);
        const recId = result?.recommendation?.recommendation_id;
        if (!recId) {
          setState({
            kind: "error",
            message: `Unexpected compute response: ${JSON.stringify(result).slice(0, 200)}`,
          });
          return;
        }
        setState({ kind: "success", recommendationId: recId });
      } catch (err) {
        setState({ kind: "error", message: String(err) });
      }
    })();
  }, [sessionId]);

  // Navigate when we have a recommendation ID.
  useEffect(() => {
    if (state.kind === "success") {
      navigate(`/results/${state.recommendationId}`);
    }
  }, [state, navigate]);

  if (state.kind === "error") {
    return (
      <div className="mx-auto max-w-md text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden />
        <h2 className="mt-4 text-xl font-semibold text-slate-900">
          Couldn't compute your recommendations
        </h2>
        <p className="mt-2 text-sm text-slate-600">{state.message}</p>
        <Button
          className="mt-6"
          onClick={() => {
            fired.current = false;
            setState({ kind: "idle" });
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md text-center">
      <div className="relative inline-flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-200 opacity-60" />
        <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Sparkles className="h-6 w-6" aria-hidden />
        </span>
      </div>
      <h2 className="mt-6 text-xl font-semibold text-slate-900">
        Computing your recommendations…
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Filtering for safety, ranking by your priorities, writing the
        explanations. Usually takes just a second.
      </p>

      {state.kind === "success" && (
        <Link
          to={`/results/${state.recommendationId}`}
          className="mt-6 inline-block text-sm font-medium text-emerald-700 underline hover:text-emerald-800"
        >
          Continue to your results →
        </Link>
      )}

      {/* tiny diagnostic state — visible only in dev */}
      {import.meta.env.DEV && (
        <p className="mt-8 font-mono text-[10px] text-slate-400">
          state: {state.kind} · session: {sessionId?.slice(0, 16)}…
        </p>
      )}
    </div>
  );
}
