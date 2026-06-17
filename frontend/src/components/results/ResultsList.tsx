import { useMemo, useState } from "react";
import type { RankedProduct } from "@/lib/schemas";
import { ResultCard } from "./ResultCard";

type Props = {
  products: RankedProduct[];
};

type SortKey = "match" | "trust";

const SORTERS: Record<SortKey, (a: RankedProduct, b: RankedProduct) => number> = {
  match: (a, b) => b.final_rank_score - a.final_rank_score,
  trust: (a, b) => b.product_trust_score - a.product_trust_score,
};

export function ResultsList({ products }: Props) {
  const [sort, setSort] = useState<SortKey>("match");
  const sorted = useMemo(() => [...products].sort(SORTERS[sort]), [products, sort]);

  if (products.length === 0) return null;

  return (
    <section>
      <header className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-slate-900">All matches</h2>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Sort by</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm font-medium text-slate-800 shadow-sm focus:border-emerald-400 focus:outline-none"
          >
            <option value="match">Best match</option>
            <option value="trust">Trust score</option>
          </select>
        </label>
      </header>
      <div className="space-y-3">
        {sorted.map((p, i) => (
          <ResultCard key={p.product_id} product={p} rank={i + 1} />
        ))}
      </div>
    </section>
  );
}
