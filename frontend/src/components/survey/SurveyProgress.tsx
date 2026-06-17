type Props = {
  current: number;
  total: number;
};

export function SurveyProgress({ current, total }: Props) {
  const pct = Math.round((current / total) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium text-slate-600">
          Step {current} of {total}
        </p>
        <p className="text-sm text-slate-500">{pct}%</p>
      </div>
      <div
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
      >
        <div
          className="h-full bg-emerald-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
