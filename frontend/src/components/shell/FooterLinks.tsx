import { Link } from "react-router-dom";

const LEGAL = [
  { to: "/disclosures", label: "Disclosures" },
  { to: "/disclosures/privacy", label: "Privacy" },
  { to: "/faq", label: "FAQ" },
];

const TRUST = [
  { to: "/about", label: "About" },
  { to: "/about-trust/how-we-earn-trust", label: "How we earn trust" },
  { to: "/methodology", label: "Methodology" },
];

export function FooterLinks() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Trust
            </p>
            <ul className="mt-3 space-y-2">
              {TRUST.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-sm text-slate-600 hover:text-emerald-700"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Legal
            </p>
            <ul className="mt-3 space-y-2">
              {LEGAL.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-sm text-slate-600 hover:text-emerald-700"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Independence
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Brands cannot pay for a better score. Scores are calculated by
              data, not dollars.
            </p>
          </div>
        </div>

        <p className="mt-10 text-xs text-slate-400">
          For information only — not medical advice. Always talk to your
          healthcare provider before starting a new supplement.
        </p>
      </div>
    </footer>
  );
}
