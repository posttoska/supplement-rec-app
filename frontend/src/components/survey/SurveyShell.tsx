import { Outlet, useLocation, useOutletContext } from "react-router-dom";
import { useEnsureSurveySession } from "@/lib/hooks/useSurveySession";
import type { SurveySession } from "@/lib/schemas";
import { SurveyProgress } from "./SurveyProgress";
import { PrivacyFooter } from "./PrivacyFooter";

type SurveyOutletContext = {
  session: SurveySession;
  sessionId: string;
};

/**
 * Wraps every /survey/* route with the shared chrome: title, sub-title,
 * progress bar, content slot, privacy footer. Also makes sure there's an
 * active session before rendering — auto-creates one on first entry.
 */
export function SurveyShell() {
  const location = useLocation();
  const { session, sessionId, isLoading } = useEnsureSurveySession();

  const currentStep = parseStepNumber(location.pathname);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="text-center">
        <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">
          Find what works for you
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Answer a few questions to get personalised supplement recommendations
          based on your goals, safety needs, and preferences.
        </p>
      </header>

      {currentStep > 0 && (
        <div className="mx-auto mt-8 max-w-md">
          <SurveyProgress current={currentStep} total={4} />
        </div>
      )}

      <div className="mt-8">
        {isLoading || !session || !sessionId ? (
          <SkeletonForm />
        ) : (
          <Outlet context={{ session, sessionId } satisfies SurveyOutletContext} />
        )}
      </div>

      <PrivacyFooter />
    </div>
  );
}

/** Type-safe accessor for child step components. */
export function useSurveyOutlet(): SurveyOutletContext {
  return useOutletContext<SurveyOutletContext>();
}

function parseStepNumber(pathname: string): number {
  const m = pathname.match(/\/survey\/step(\d)/);
  if (!m) return 0;
  return parseInt(m[1] ?? "0", 10);
}

function SkeletonForm() {
  return (
    <div className="space-y-4">
      <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-slate-200" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-slate-200" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-slate-200" />
    </div>
  );
}
