import { forwardRef, type SelectHTMLAttributes } from "react";

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean;
};

export const Select = forwardRef<HTMLSelectElement, Props>(function Select(
  { invalid, className, children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      {...rest}
      className={`block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm transition focus:outline-none focus-visible:ring-2 ${
        invalid
          ? "border-rose-400 focus-visible:ring-rose-300"
          : "border-slate-300 focus-visible:border-emerald-400 focus-visible:ring-emerald-200"
      } ${className ?? ""}`}
    >
      {children}
    </select>
  );
});
