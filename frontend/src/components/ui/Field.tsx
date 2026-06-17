import type { ReactNode } from "react";

type Props = {
  label: string;
  htmlFor?: string;
  helpText?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
};

/**
 * Standard form field wrapper. Pairs a label with its input(s) and renders
 * helper / error text in a consistent slot.
 */
export function Field({ label, htmlFor, helpText, error, required, children }: Props) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-slate-900"
      >
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>
      {helpText && <p className="mt-1 text-sm text-slate-500">{helpText}</p>}
      <div className="mt-2">{children}</div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
