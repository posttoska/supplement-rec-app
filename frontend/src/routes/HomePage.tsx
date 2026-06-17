import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Compass, Search, ShieldCheck, FlaskConical, Wallet } from "lucide-react";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      {/* Hero */}
      <section className="text-center">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium tracking-wide text-emerald-800 uppercase">
          Independent · Science-backed · Transparent
        </span>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Find what works for you
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          Personalised supplement recommendations based on your goals, safety
          needs, and preferences. No paid placements. Just evidence.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/survey/step1"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Compass className="h-5 w-5" aria-hidden />
            Find my supplement
            <span className="ml-1 text-emerald-200 text-sm font-normal">
              · 2-min quiz
            </span>
          </Link>
          <Link
            to="/browse"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Search className="h-5 w-5" aria-hidden />
            Browse all scores
          </Link>
        </div>
      </section>

      {/* Trust strip */}
      <section className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
        <TrustPoint
          Icon={ShieldCheck}
          title="100% independent"
          body="Brands cannot pay for a better score."
        />
        <TrustPoint
          Icon={FlaskConical}
          title="Science-backed"
          body="Every score is traceable to peer-reviewed evidence."
        />
        <TrustPoint
          Icon={Wallet}
          title="Honest about money"
          body="Affiliate links are disclosed. Scores are unaffected."
        />
      </section>

      {/* "How it works" */}
      <section className="mt-20">
        <h2 className="text-2xl font-semibold text-slate-900">How it works</h2>
        <ol className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <Step n={1} title="Tell us your goals">
            Persona, goals, and any safety constraints — 4 quick questions.
          </Step>
          <Step n={2} title="We rank what fits">
            Hard-filter unsafe products, then rank by your priorities.
          </Step>
          <Step n={3} title="See the proof">
            Plain-English explanations for every recommendation.
          </Step>
        </ol>
      </section>
    </div>
  );
}

function TrustPoint({
  Icon,
  title,
  body,
}: {
  Icon: typeof ShieldCheck;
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

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="rounded-lg bg-white p-5 ring-1 ring-slate-200">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">
        {n}
      </span>
      <p className="mt-3 font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{children}</p>
    </li>
  );
}
