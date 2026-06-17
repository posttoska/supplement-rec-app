import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthCard({ title, subtitle, children, footer }: Props) {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link
          to="/"
          className="mx-auto mb-4 flex w-fit items-center gap-2 text-slate-600 hover:text-emerald-700"
        >
          <Sparkles className="h-5 w-5 text-emerald-600" aria-hidden />
          <span className="font-semibold tracking-tight">supplement-rec</span>
        </Link>
        <h1 className="text-center text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-center text-sm text-slate-600">{subtitle}</p>
        )}
        <div className="mt-6">{children}</div>
        {footer && (
          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
            {footer}
          </div>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">
        We never sell your answers. Your privacy is protected.
      </p>
    </div>
  );
}
