import type { ProductSummary } from "@/lib/schemas";
import { ProductCard } from "./ProductCard";

type Props = {
  products: ProductSummary[];
};

export function ProductGrid({ products }: Props) {
  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
        <p className="text-sm text-slate-600">
          No products match those filters. Try loosening the score range or
          switching category.
        </p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <ProductCard key={p.product_id} product={p} />
      ))}
    </div>
  );
}
