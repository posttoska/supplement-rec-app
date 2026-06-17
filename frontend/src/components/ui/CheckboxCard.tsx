import type { InputHTMLAttributes } from "react";
import { Check } from "lucide-react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  description?: string;
};

/**
 * Selectable card with a hidden checkbox input. Used for the secondary-goal
 * multi-select (Step 2) and multi-selects in Step 3.
 */
export function CheckboxCard({ label, description, ...rest }: Props) {
  return (
    <label
      className={`relative flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition hover:border-emerald-400 hover:bg-emerald-50/40 ${
        rest.checked
          ? "border-emerald-500 bg-emerald-50"
          : "border-slate-200 bg-white"
      } ${rest.disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <input {...rest} type="checkbox" className="peer sr-only" />
      <span
        aria-hidden
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition ${
          rest.checked
            ? "border-emerald-500 bg-emerald-500 text-white"
            : "border-slate-300 bg-white"
        }`}
      >
        {rest.checked && <Check className="h-3 w-3" />}
      </span>
      <span className="flex flex-1 flex-col">
        <span className="text-sm font-semibold text-slate-900">{label}</span>
        {description && (
          <span className="mt-0.5 text-xs text-slate-500">{description}</span>
        )}
      </span>
    </label>
  );
}
