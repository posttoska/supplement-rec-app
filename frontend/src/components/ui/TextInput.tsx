import { forwardRef, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export const TextInput = forwardRef<HTMLInputElement, Props>(function TextInput(
  { invalid, className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      {...rest}
      className={`block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm transition placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 ${
        invalid
          ? "border-rose-400 focus-visible:ring-rose-300"
          : "border-slate-300 focus-visible:border-emerald-400 focus-visible:ring-emerald-200"
      } ${className ?? ""}`}
    />
  );
});
