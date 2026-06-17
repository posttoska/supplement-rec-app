type Props = {
  label: string;
  helpText: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  anchorLow?: string;
  anchorHigh?: string;
};

/**
 * A labelled 1-5 priority slider. Used for the four Step 4 sliders.
 * Native range input with discrete steps + a numeric badge + anchor labels.
 */
export function SliderRow({
  label,
  helpText,
  value,
  onChange,
  min = 1,
  max = 5,
  anchorLow = "Not important",
  anchorHigh = "Very important",
}: Props) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-sm font-semibold text-slate-900">{label}</label>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
          <span className="font-mono">{value}</span>
          <span className="text-emerald-500/70">/ {max}</span>
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-500">{helpText}</p>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="mt-3 block w-full accent-emerald-600"
      />
      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
        <span>{anchorLow}</span>
        <span>{anchorHigh}</span>
      </div>
    </div>
  );
}
