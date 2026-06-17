import { scoreToTier, TIER_CLASSES, TIER_LABEL } from "@/lib/utils/score-tier";

type Props = {
  score: number;
  size?: "sm" | "md" | "lg";
  showTier?: boolean;
  showScore?: boolean;
};

const SIZE = {
  sm: "h-7 px-2 text-xs",
  md: "h-9 px-3 text-sm",
  lg: "h-12 px-4 text-base",
};

/** Score badge — tier-colored pill showing the 0-100 number + tier label. */
export function ScoreBadge({
  score,
  size = "md",
  showTier = true,
  showScore = true,
}: Props) {
  const tier = scoreToTier(score);
  const classes = TIER_CLASSES[tier];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ${classes.bg} ${classes.text} ${classes.ring} ${SIZE[size]}`}
      title={TIER_LABEL[tier]}
    >
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${classes.dot}`} aria-hidden />
      {showScore && <span className="font-mono">{score}</span>}
      {showTier && (
        <span className={`${showScore ? "ml-0.5 font-medium" : "font-semibold"}`}>
          {TIER_LABEL[tier]}
        </span>
      )}
    </span>
  );
}
