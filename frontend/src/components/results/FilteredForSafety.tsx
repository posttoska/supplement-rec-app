import type { FilteredForSafety as Filtered } from "@/lib/schemas";
import { labelFor, type ReasonCode } from "@/lib/constants/reason-codes";
import { ShieldAlert } from "lucide-react";

type Props = {
  filtered: Filtered;
};

/**
 * "Filtered for safety" summary block — rendered above the ranked list when
 * the eligibility filter excluded any products. PRD §12.4.
 */
export function FilteredForSafety({ filtered }: Props) {
  if (filtered.excluded_products_count === 0) return null;

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <ShieldAlert className="h-4 w-4" aria-hidden />
        Filtered for safety
      </h2>
      <p className="mt-1 text-sm text-amber-900/80">
        {filtered.excluded_products_count} products were excluded based on your
        survey answers. Top reasons:
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {filtered.top_reasons.map((r) => (
          <li
            key={r.reason}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-amber-900 ring-1 ring-amber-200"
          >
            <span>{labelFor(r.reason as ReasonCode)}</span>
            <span className="font-mono text-amber-700">{r.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
