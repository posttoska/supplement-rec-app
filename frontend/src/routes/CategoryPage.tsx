import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Tag } from "lucide-react";
import { useCategory } from "@/lib/hooks/useCategories";
import { CategoryNotFoundError } from "@/lib/api/categories";
import { ProductGrid } from "@/components/product/ProductGrid";
import {
  scoreToTier,
  TIER_LABEL,
  TIER_CLASSES,
} from "@/lib/utils/score-tier";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError, error } = useCategory(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-sm text-slate-500">Loading category...</p>
      </div>
    );
  }

  if (isError || !data) {
    const isNotFound = error instanceof CategoryNotFoundError;
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/categories"
          className="inline-flex items-center gap-1 text-sm text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to categories
        </Link>
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <p className="text-base font-semibold text-slate-900">
            {isNotFound ? "Category not found" : "Could not load category"}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {isNotFound
              ? `We do not have a category called "${slug}".`
              : "Please try again in a moment."}
          </p>
        </div>
      </div>
    );
  }

  const { category, top_products } = data;
  const avg =
    typeof category.average_trust_score === "number"
      ? Math.round(category.average_trust_score)
      : null;
  const tier = avg !== null ? scoreToTier(avg) : null;
  const cls = tier ? TIER_CLASSES[tier] : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/categories"
        className="inline-flex items-center gap-1 text-sm text-emerald-700 hover:text-emerald-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to categories
      </Link>

      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-emerald-600" aria-hidden />
            <h1 className="text-3xl font-semibold text-slate-900">
              {category.label}
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {category.product_count}{" "}
            {category.product_count === 1 ? "product" : "products"} scored in
            this category
          </p>
        </div>

        {avg !== null && cls && tier && (
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1">
              <span
                className={`inline-block rounded-md px-3 py-1 font-mono text-2xl font-semibold ${cls.bg} ${cls.text}`}
              >
                {avg}
              </span>
              <span className="text-sm text-slate-500">/100</span>
            </div>
            <p className="mt-1 text-xs tracking-wide text-slate-500 uppercase">
              Average ({TIER_LABEL[tier]})
            </p>
          </div>
        )}
      </header>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-slate-900">
          Top-rated products
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Sorted by trust score. Click any product to see its full breakdown.
        </p>
        <div className="mt-6">
          <ProductGrid products={top_products} />
        </div>
      </section>
    </div>
  );
}
