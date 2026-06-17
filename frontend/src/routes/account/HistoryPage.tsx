import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Compass } from "lucide-react";

import { AccountTabs } from "@/components/account/AccountTabs";
import { useMyRecommendations } from "@/lib/hooks/useAccount";

const GOAL_LABEL: Record<string, string> = {
  sleep: "Better sleep",
  energy: "More energy",
  joint: "Joint health",
  immune: "Immune support",
  mental_clarity: "Mental clarity",
  heart: "Heart health",
  bone: "Bone health",
  digestive: "Digestive health",
  other: "Other goal",
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function HistoryPage() {
  const { data, isLoading, isError } = useMyRecommendations();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <h1 className="text-3xl font-semibold text-slate-900">Account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your account email, password, and saved recommendations.
        </p>
      </header>

      <div className="mt-8">
        <AccountTabs />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">
          Recommendation history
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Past surveys you have completed. Click any entry to see the full
          ranked list again.
        </p>

        <div className="mt-6">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading history...</p>
          ) : isError ? (
            <p className="text-sm text-rose-600">Could not load history.</p>
          ) : !data || data.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
              <Compass className="mx-auto h-8 w-8 text-slate-400" aria-hidden />
              <p className="mt-3 text-base font-semibold text-slate-900">
                No recommendations yet
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Take the survey and your results will appear here.
              </p>
              <Link
                to="/survey/step1"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Start the survey
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {data.items.map((item) => {
                const goalLabel =
                  (item.primary_goal && GOAL_LABEL[item.primary_goal]) ||
                  item.primary_goal ||
                  "Recommendation";
                return (
                  <li key={item.recommendation_id}>
                    <Link
                      to={`/results/${item.recommendation_id}`}
                      className="group block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-emerald-300 hover:shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-700">
                            {goalLabel}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" aria-hidden />
                              {formatDate(item.created_at)}
                            </span>
                            {item.persona_type && (
                              <span>Persona: {item.persona_type}</span>
                            )}
                          </div>
                        </div>
                        <div className="text-right text-xs text-slate-500">
                          <p>
                            <span className="font-mono text-sm font-semibold text-emerald-700">
                              {item.eligible_products_count}
                            </span>{" "}
                            eligible
                          </p>
                          <p className="mt-0.5">
                            <span className="font-mono text-sm font-semibold text-slate-700">
                              {item.excluded_products_count}
                            </span>{" "}
                            excluded
                          </p>
                        </div>
                      </div>
                      <footer className="mt-3 flex items-center justify-end border-t border-slate-100 pt-3 text-xs font-medium text-emerald-700 group-hover:text-emerald-800">
                        View results
                        <ArrowRight className="ml-1 h-3 w-3" aria-hidden />
                      </footer>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
