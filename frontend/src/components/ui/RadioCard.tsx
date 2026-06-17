import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  description?: string;
  icon?: ReactNode;
};

/**
 * Selectable card with a hidden radio input. Used for the persona picker
 * (Step 1) and primary-goal picker (Step 2).
 */
export function RadioCard({ label, description, icon, ...rest }: Props) {
  return (
    <label
      className={`relative flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition hover:border-emerald-400 hover:bg-emerald-50/40 ${
        rest.checked
          ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200"
          : "border-slate-200 bg-white"
      }`}
    >
      <input {...rest} type="radio" className="peer sr-only" />
      {icon && (
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${rest.checked ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
          aria-hidden
        >
          {icon}
        </span>
      )}
      <span className="flex flex-1 flex-col">
        <span className="text-sm font-semibold text-slate-900">{label}</span>
        {description && (
          <span className="mt-0.5 text-xs text-slate-500">{description}</span>
        )}
      </span>
    </label>
  );
}
