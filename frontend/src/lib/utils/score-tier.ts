/**
 * Map a 0-100 trust score to a named tier + Tailwind classes.
 * Matches the live gaiaproof.com naming (Proven instead of "Excellent").
 */

export type Tier = "proven" | "good" | "fair" | "poor";

export const TIER_LABEL: Record<Tier, string> = {
  proven: "Proven",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
};

export const TIER_RANGE: Record<Tier, string> = {
  proven: "85–100",
  good: "70–84",
  fair: "50–69",
  poor: "0–49",
};

export const TIER_DESCRIPTION: Record<Tier, string> = {
  proven: "Strong scientific backing with excellent safety. Recommended with confidence.",
  good: "Solid evidence base with minor gaps. Generally recommended.",
  fair: "Limited evidence or notable safety concerns. Use with caution and medical guidance.",
  poor: "Insufficient evidence, safety concerns, or transparency issues. Not recommended.",
};

export const TIER_CLASSES: Record<Tier, { bg: string; text: string; ring: string; dot: string }> = {
  proven: {
    bg: "bg-emerald-100",
    text: "text-emerald-900",
    ring: "ring-emerald-300",
    dot: "bg-emerald-500",
  },
  good: {
    bg: "bg-lime-100",
    text: "text-lime-900",
    ring: "ring-lime-300",
    dot: "bg-lime-500",
  },
  fair: {
    bg: "bg-amber-100",
    text: "text-amber-900",
    ring: "ring-amber-300",
    dot: "bg-amber-500",
  },
  poor: {
    bg: "bg-rose-100",
    text: "text-rose-900",
    ring: "ring-rose-300",
    dot: "bg-rose-500",
  },
};

export function scoreToTier(score: number): Tier {
  if (score >= 85) return "proven";
  if (score >= 70) return "good";
  if (score >= 50) return "fair";
  return "poor";
}
