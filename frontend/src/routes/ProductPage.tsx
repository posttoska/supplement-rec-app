import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  AlertCircle,
  FlaskConical,
  Beaker,
  Info,
} from "lucide-react";
import { useProduct } from "@/lib/hooks/useProducts";
import { ScoreBadge } from "@/components/product/ScoreBadge";
import {
  scoreToTier,
  TIER_DESCRIPTION,
  TIER_LABEL,
} from "@/lib/utils/score-tier";
import { Button } from "@/components/ui/Button";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useProduct(id);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="h-8 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 h-32 animate-pulse rounded-xl bg-slate-200" />
        <div className="mt-3 h-24 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center sm:px-6">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden />
        <h1 className="mt-4 text-xl font-semibold text-slate-900">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {error instanceof Error ? error.message : "Try the catalog browser."}
        </p>
        <Button className="mt-6" onClick={() => navigate("/browse")}>
          Browse all products
        </Button>
      </div>
    );
  }

  const p = data;
  const tier = p.trust_score != null ? scoreToTier(p.trust_score) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Back link */}
      <Link
        to="/browse"
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to browse
      </Link>

      {/* Header */}
      <header className="mt-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:justify-between">
          <div>
            {p.brand_name && (
              <p className="text-sm text-slate-500">{p.brand_name}</p>
            )}
            <h1 className="mt-0.5 text-2xl font-semibold text-slate-900 sm:text-3xl">
              {p.product_name}
            </h1>
            {p.description && (
              <p className="mt-3 max-w-2xl text-sm text-slate-600">
                {p.description}
              </p>
            )}
          </div>
          {p.trust_score != null && (
            <ScoreBadge score={p.trust_score} size="lg" />
          )}
        </div>

        {tier && (
          <p className="mt-4 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">
              {TIER_LABEL[tier]}
            </span>{" "}
            — {TIER_DESCRIPTION[tier]}
          </p>
        )}

        {p.product_url && (
          <a
            href={p.product_url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
          >
            Product page
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </header>

      {/* Score breakdown */}
      <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Score breakdown
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Trust score = weighted aggregate of the five dimensions below.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <ScoreTile label="Evidence" value={p.evidence_score} />
          <ScoreTile label="Safety" value={p.safety_score} />
          <ScoreTile label="Quality" value={p.rating_score} />
          <ScoreTile label="Value" value={p.value_score} />
          <ScoreTile label="Trust" value={p.trust_score} />
        </div>
      </section>

      {/* Placeholder panels — Phase 2 content */}
      <section className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <PlaceholderPanel
          Icon={FlaskConical}
          title="Research & evidence"
          body="Study summaries, mechanism of action, traditional-use evidence. Phase 2."
        />
        <PlaceholderPanel
          Icon={Beaker}
          title="Ingredient analysis"
          body="Per-ingredient evidence, dosage adequacy, purity testing. Phase 2."
        />
      </section>

      {/* Disclaimer */}
      <aside className="mt-8 flex items-start gap-2 rounded-md bg-slate-100 p-4 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          Recommendations are informational and not medical advice. Always talk
          to your healthcare provider before starting a new supplement.
        </p>
      </aside>
    </div>
  );
}

function ScoreTile({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) {
  return (
    <div className="rounded-lg bg-slate-50 p-3 text-center">
      <p className="text-[10px] tracking-wide text-slate-500 uppercase">
        {label}
      </p>
      <p className="mt-1 font-mono text-2xl font-semibold text-slate-900">
        {value ?? "—"}
      </p>
      <p className="text-[10px] text-slate-400">/ 100</p>
    </div>
  );
}

function PlaceholderPanel({
  Icon,
  title,
  body,
}: {
  Icon: typeof FlaskConical;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
      <Icon className="h-5 w-5 text-slate-400" aria-hidden />
      <h3 className="mt-2 text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">{body}</p>
    </div>
  );
}
