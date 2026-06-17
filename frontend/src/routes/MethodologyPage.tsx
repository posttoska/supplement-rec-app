import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  FlaskConical,
  ShieldCheck,
  BookOpen,
  Wallet,
  Star,
  Award,
} from "lucide-react";
import { scoreToTier, TIER_LABEL, TIER_RANGE, TIER_CLASSES } from "@/lib/utils/score-tier";

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <header>
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium tracking-wide text-emerald-800 uppercase">
          How we score
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Methodology
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          Every product is scored on five independent dimensions. No brand can
          pay for a higher score. Scores update when the source data changes.
        </p>
      </header>

      {/* The five dimensions */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold text-slate-900">
          The five dimensions
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Each dimension returns an integer from 0 to 100. They are stored in
          a pre-computed data layer so ranking is fast at request time.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Dimension
            Icon={Star}
            title="Rating"
            body="Customer rating widget on the product page, dampened by vote count. A 5-star product with 3 reviews scores lower than a 4.5-star product with 4000 reviews."
          />
          <Dimension
            Icon={ShieldCheck}
            title="Safety"
            body="Warnings, contraindications, drug interactions, and population restrictions found on the page. More signals raise the score; severe risks lower it."
          />
          <Dimension
            Icon={BookOpen}
            title="Evidence"
            body="Average of three sub-scores: clinical studies (weight 1.5), third-party certificates (1.2), and anecdotal reviews (0.8). Marketing claims without a citation count for nothing."
          />
          <Dimension
            Icon={Wallet}
            title="Value"
            body="Customer value widget when present on the product page, dampened by the same vote-count curve as the rating score. Absent on roughly half of products."
          />
          <Dimension
            Icon={Award}
            title="Trust"
            body="Trust signals such as verified-buyer badges, doctor recommendations, and brand credibility. Same shape as the safety formula."
          />
          <Dimension
            Icon={FlaskConical}
            title="Aggregate score"
            body="The five dimensions are stored on one product_estimation_dl row per product. The ranking engine reads this row directly, no joins at query time."
          />
        </div>
      </section>

      {/* Tier scale */}
      <section className="mt-14">
        <h2 className="text-xl font-semibold text-slate-900">Score tiers</h2>
        <p className="mt-2 text-sm text-slate-600">
          Numeric scores map to four named tiers shown on every product card.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Tier score={92} description="Strong scientific backing with excellent safety. Recommended with confidence." />
          <Tier score={76} description="Solid evidence base with minor gaps. Generally recommended." />
          <Tier score={58} description="Limited evidence or notable safety concerns. Use with caution." />
          <Tier score={35} description="Insufficient evidence, safety concerns, or transparency issues. Not recommended." />
        </div>
      </section>

      {/* Personalised ranking */}
      <section className="mt-14">
        <h2 className="text-xl font-semibold text-slate-900">
          How personalised ranking works
        </h2>
        <ol className="mt-4 space-y-3 text-sm text-slate-700">
          <Phase
            n={1}
            title="Eligibility filter (hard gates)"
          >
            Products that do not match the user&apos;s age band, persona,
            pregnancy status, dietary restrictions, or medication classes
            are removed from the result set entirely. Reason codes are
            tracked per excluded product.
          </Phase>
          <Phase
            n={2}
            title="Weighted ranking"
          >
            For the remaining products, a base score is computed from goal
            fit and the user&apos;s priority sliders for evidence, value,
            and brand reputation. The result is multiplied by a soft trust
            floor that demotes, but never blacklists, low-trust products.
          </Phase>
          <Phase
            n={3}
            title="Explanation generation"
          >
            The top 10 products receive plain-English bullet explanations
            covering fit reasons, safety summary, evidence summary, and
            trade-offs. No claims of guaranteed outcomes.
          </Phase>
        </ol>
      </section>

      {/* Safety note */}
      <section className="mt-14 rounded-lg border border-amber-200 bg-amber-50 p-5">
        <h3 className="text-sm font-semibold text-amber-900">
          Safety is an exclusion gate, not a low score
        </h3>
        <p className="mt-2 text-sm text-amber-900/80">
          A product that is unsafe for a given user does not appear in their
          results with a low score. It is removed entirely. This prevents
          accidental exposure to unsuitable products through ranking quirks.
        </p>
      </section>

      {/* Updates */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold text-slate-900">When scores change</h2>
        <p className="mt-2 text-sm text-slate-600">
          Scores are recomputed whenever the underlying product data changes,
          for example when a manufacturer updates the label or a new
          third-party certification is published. Methodology tuning runs
          against the raw data without re-scraping.
        </p>
      </section>

      <footer className="mt-12 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
        Have a question about a specific score?{" "}
        <Link to="/faq" className="font-medium text-emerald-700 hover:text-emerald-800">
          See the FAQ
        </Link>
        .
      </footer>
    </div>
  );
}

function Dimension({
  Icon,
  title,
  body,
}: {
  Icon: typeof Star;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <Icon className="h-6 w-6 text-emerald-600" aria-hidden />
      <p className="mt-3 font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{body}</p>
    </div>
  );
}

function Tier({ score, description }: { score: number; description: string }) {
  const tier = scoreToTier(score);
  const cls = TIER_CLASSES[tier];
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`inline-block h-2 w-2 rounded-full ${cls.dot}`} aria-hidden />
          <span className="font-semibold text-slate-900">{TIER_LABEL[tier]}</span>
        </div>
        <span className={`rounded-md px-2 py-0.5 font-mono text-sm ${cls.bg} ${cls.text}`}>
          {TIER_RANGE[tier]}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  );
}

function Phase({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="rounded-lg bg-white p-4 ring-1 ring-slate-200">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">
          {n}
        </span>
        <span className="font-semibold text-slate-900">{title}</span>
      </div>
      <p className="mt-2 text-sm text-slate-700">{children}</p>
    </li>
  );
}
