import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ShieldCheck,
  FlaskConical,
  Wallet,
  AlertTriangle,
  Crown,
  ArrowRight,
} from "lucide-react";
import type { RankedProduct } from "@/lib/schemas";
import { ScoreBadge } from "@/components/product/ScoreBadge";

type Props = {
  product: RankedProduct;
  rank?: number;
  /** Whether to mark this card as a "Top match". */
  highlight?: boolean;
};

export function ResultCard({ product: p, rank, highlight }: Props) {
  return (
    <article
      className={`rounded-xl border bg-white p-4 transition sm:p-5 ${
        highlight
          ? "border-emerald-200 ring-1 ring-emerald-200"
          : "border-slate-200"
      }`}
    >
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {highlight && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                <Crown className="h-3 w-3" aria-hidden />
                Top match
              </span>
            )}
            {p.fit_for_primary_goal && !highlight && (
              <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
                Primary goal fit
              </span>
            )}
            {rank !== undefined && (
              <span className="font-mono text-[11px] text-slate-400">
                #{rank}
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-lg font-semibold text-slate-900">
            {p.product_name}
          </h3>
        </div>
        <ScoreBadge score={p.product_trust_score} size="md" />
      </header>

      {/* Bullets */}
      <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
        <BulletList
          Icon={CheckCircle2}
          colorClass="text-emerald-600"
          title="Why it fits"
          items={p.fit_reasons}
        />
        <BulletList
          Icon={ShieldCheck}
          colorClass="text-sky-600"
          title="Safety"
          items={p.safety_summary}
        />
        <BulletList
          Icon={FlaskConical}
          colorClass="text-violet-600"
          title="Evidence"
          items={p.evidence_summary}
        />
        {p.value_summary && p.value_summary.length > 0 && (
          <BulletList
            Icon={Wallet}
            colorClass="text-amber-600"
            title="Value"
            items={p.value_summary}
          />
        )}
        {p.tradeoffs && p.tradeoffs.length > 0 && (
          <BulletList
            Icon={AlertTriangle}
            colorClass="text-orange-600"
            title="Trade-offs"
            items={p.tradeoffs}
          />
        )}
      </div>

      {/* Footer link */}
      <footer className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="font-mono text-xs text-slate-400">
          Match {Math.round(p.final_rank_score * 100)}/100
        </span>
        <Link
          to={`/products/${p.product_id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
        >
          View details
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </footer>
    </article>
  );
}

function BulletList({
  Icon,
  colorClass,
  title,
  items,
}: {
  Icon: typeof CheckCircle2;
  colorClass: string;
  title: string;
  items: string[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {title}
      </p>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((text, i) => (
          <li key={i} className="flex items-start gap-1.5 text-sm text-slate-700">
            <Icon
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${colorClass}`}
              aria-hidden
            />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
