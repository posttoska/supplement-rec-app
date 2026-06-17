import { Link } from "react-router-dom";
import { Tag, ArrowRight } from "lucide-react";
import { useCategories } from "@/lib/hooks/useCategories";
import { scoreToTier, TIER_LABEL, TIER_CLASSES } from "@/lib/utils/score-tier";

export default function CategoriesIndex() {
  const { data, isLoading, isError } = useCategories();
  const items = data?.items ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <h1 className="text-3xl font-semibold text-slate-900">
          Browse by category
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Explore supplements grouped by type. Each card shows how many
          products we have scored in that category.
        </p>
      </header>

      <div className="mt-8">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading categories...</p>
        ) : isError ? (
          <p className="text-sm text-rose-600">Could not load categories.</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500">No categories available yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => {
              const avg =
                typeof c.average_trust_score === "number"
                  ? Math.round(c.average_trust_score)
                  : null;
              const tier = avg !== null ? scoreToTier(avg) : null;
              const cls = tier ? TIER_CLASSES[tier] : null;
              return (
                <Link
                  key={c.slug}
                  to={`/categories/${c.slug}`}
                  className="group block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-emerald-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-emerald-600" aria-hidden />
                        <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-emerald-700">
                          {c.label}
                        </h3>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">
                        {c.product_count}{" "}
                        {c.product_count === 1 ? "product" : "products"} scored
                      </p>
                    </div>
                    {avg !== null && cls && tier && (
                      <div className="text-right">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 font-mono text-sm ${cls.bg} ${cls.text}`}
                        >
                          {avg}
                        </span>
                        <p className="mt-1 text-[10px] tracking-wide text-slate-500 uppercase">
                          Avg {TIER_LABEL[tier]}
                        </p>
                      </div>
                    )}
                  </div>
                  <footer className="mt-4 flex items-center justify-end border-t border-slate-100 pt-3 text-xs font-medium text-emerald-700 group-hover:text-emerald-800">
                    View category
                    <ArrowRight className="ml-1 h-3 w-3" aria-hidden />
                  </footer>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
