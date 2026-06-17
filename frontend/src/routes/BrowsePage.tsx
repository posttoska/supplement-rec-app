import { useState } from "react";
import { Search } from "lucide-react";
import { useProducts } from "@/lib/hooks/useProducts";
import type { ListProductsParams } from "@/lib/api/products";
import { ProductGrid } from "@/components/product/ProductGrid";
import { TextInput } from "@/components/ui/TextInput";

const CATEGORY_CHIPS = [
  { value: "", label: "All" },
  { value: "vitamins", label: "Vitamins" },
  { value: "minerals", label: "Minerals" },
  { value: "herbals", label: "Herbals" },
  { value: "probiotics", label: "Probiotics" },
  { value: "omega", label: "Omega" },
  { value: "collagen", label: "Collagen" },
] as const;

const SCORE_OPTIONS = [
  { value: 0, label: "All scores" },
  { value: 70, label: "70+ (Good)" },
  { value: 85, label: "85+ (Proven)" },
] as const;

const SORT_OPTIONS = [
  { value: "trust_score" as const, label: "Trust score" },
  { value: "evidence_score" as const, label: "Evidence" },
  { value: "price" as const, label: "Price" },
] as const;

export default function BrowsePage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  const [minScore, setMinScore] = useState<number>(0);
  const [sort, setSort] = useState<ListProductsParams["sort"]>("trust_score");

  const params: ListProductsParams = {
    category: category || undefined,
    min_score: minScore || undefined,
    sort,
    limit: 50,
  };
  const { data, isLoading, isError } = useProducts(params);

  const lowerSearch = search.trim().toLowerCase();
  const filtered = (data?.items ?? []).filter((p) => {
    if (!lowerSearch) return true;
    return (
      p.product_name.toLowerCase().includes(lowerSearch) ||
      (p.brand_name ?? "").toLowerCase().includes(lowerSearch)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <h1 className="text-3xl font-semibold text-slate-900">
          Browse trust scores
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Independently scored supplements. No paid placements.
        </p>
      </header>

      {/* Search + filters */}
      <div className="mt-6 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <TextInput
            type="search"
            placeholder="Search by product or brand…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterChips
            label="Category"
            options={CATEGORY_CHIPS}
            value={category}
            onChange={setCategory}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SelectFilter
            label="Min score"
            value={minScore}
            options={SCORE_OPTIONS}
            onChange={(v) => setMinScore(Number(v))}
          />
          <SelectFilter
            label="Sort"
            value={sort ?? "trust_score"}
            options={SORT_OPTIONS}
            onChange={(v) => setSort(v as ListProductsParams["sort"])}
          />
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : isError ? (
          <p className="text-sm text-rose-600">Could not load products.</p>
        ) : (
          <>
            <p className="mb-3 text-xs text-slate-500">
              {filtered.length} of {data?.total ?? 0} products
            </p>
            <ProductGrid products={filtered} />
          </>
        )}
      </div>
    </div>
  );
}

function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium text-slate-500">{label}:</span>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
            value === o.value
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SelectFilter<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span>{label}</span>
      <select
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          const numeric = options.find((o) => String(o.value) === raw)?.value;
          if (numeric !== undefined) onChange(numeric);
        }}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm font-medium text-slate-800 shadow-sm focus:border-emerald-400 focus:outline-none"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
