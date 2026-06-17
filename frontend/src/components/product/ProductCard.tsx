import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { ProductSummary } from "@/lib/schemas";
import { ScoreBadge } from "./ScoreBadge";

type Props = {
  product: ProductSummary;
};

export function ProductCard({ product: p }: Props) {
  return (
    <Link
      to={`/products/${p.product_id}`}
      className="group block rounded-xl border border-slate-200 bg-white p-4 transition hover:border-emerald-300 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-emerald-700">
            {p.product_name}
          </h3>
          {p.brand_name && (
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {p.brand_name}
            </p>
          )}
        </div>
        {p.trust_score !== null && p.trust_score !== undefined && (
          <ScoreBadge score={p.trust_score} size="sm" />
        )}
      </div>

      <dl className="mt-4 grid grid-cols-4 gap-1">
        <Stat label="Evidence" value={p.evidence_score} />
        <Stat label="Safety" value={p.safety_score} />
        <Stat label="Value" value={p.value_score} />
        <Stat label="Rating" value={p.rating_score} />
      </dl>

      <footer className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        {typeof p.price_per_serving === "number" ? (
          <span className="text-xs text-slate-500">
            ${p.price_per_serving.toFixed(2)} / serving
          </span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 group-hover:text-emerald-800">
          View
          <ArrowRight className="h-3 w-3" aria-hidden />
        </span>
      </footer>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: number | null | undefined }) {
  return (
    <div className="text-center">
      <dt className="text-[10px] tracking-wide text-slate-500 uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-700">
        {value ?? "—"}
      </dd>
    </div>
  );
}
