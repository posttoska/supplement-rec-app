import type { RankedProduct } from "@/lib/schemas";
import { Crown } from "lucide-react";
import { ResultCard } from "./ResultCard";

type Props = {
  products: RankedProduct[];
};

export function BestMatches({ products }: Props) {
  if (products.length === 0) return null;
  return (
    <section>
      <header className="mb-3 flex items-center gap-2">
        <Crown className="h-4 w-4 text-emerald-600" aria-hidden />
        <h2 className="text-lg font-semibold text-slate-900">
          Top {products.length} {products.length === 1 ? "match" : "matches"}
        </h2>
      </header>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {products.map((p, i) => (
          <ResultCard key={p.product_id} product={p} rank={i + 1} highlight />
        ))}
      </div>
    </section>
  );
}
