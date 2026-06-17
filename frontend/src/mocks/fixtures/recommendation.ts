import type { RankedProduct, FilteredForSafety, UserProfile } from "@/lib/schemas";

/**
 * A canonical recommendation fixture — top-5 ranked products with PRD §12.4
 * explanation bullets, plus a "Filtered for safety" summary block.
 *
 * The mocked compute endpoint deep-clones this and substitutes the survey's
 * user_profile so the response always echoes the user's actual inputs.
 */

export const MOCK_RANKED_PRODUCTS: RankedProduct[] = [
  {
    product_id: 103,
    product_name: "Vitamin D3 5000 IU",
    product_trust_score: 91,
    final_rank_score: 0.89,
    fit_for_primary_goal: true,
    fit_reasons: [
      "Strongest match for your primary goal",
      "Supports immune function and bone health",
      "Appropriate dose range for your age band",
    ],
    safety_summary: [
      "No medication conflicts based on your inputs",
      "Routine dosing guidance only",
    ],
    evidence_summary: [
      "Strong clinical evidence — multiple meta-analyses",
      "Trust score: 91/100",
    ],
    value_summary: ["Excellent value per effective dose"],
  },
  {
    product_id: 105,
    product_name: "Omega-3 Fish Oil 1200mg",
    product_trust_score: 88,
    final_rank_score: 0.83,
    fit_for_primary_goal: true,
    fit_reasons: [
      "Strong match for your priorities",
      "Backed by independent third-party testing",
    ],
    safety_summary: [
      "No safety flags based on your inputs",
      "Sourced from sustainably-caught fish",
    ],
    evidence_summary: [
      "Strong clinical evidence — well-studied",
      "Trust score: 88/100",
    ],
    value_summary: ["Good value per effective dose"],
  },
  {
    product_id: 101,
    product_name: "Magnesium Glycinate 400mg",
    product_trust_score: 84,
    final_rank_score: 0.79,
    fit_for_primary_goal: true,
    fit_reasons: [
      "Matches your primary goal",
      "Highly bioavailable form (glycinate)",
      "Gentle on digestion",
    ],
    safety_summary: ["Screened for medication interactions you selected"],
    evidence_summary: ["Solid clinical evidence", "Trust score: 84/100"],
    value_summary: ["Reasonable value for the evidence level"],
  },
  {
    product_id: 104,
    product_name: "Curcumin + Bioperine",
    product_trust_score: 82,
    final_rank_score: 0.71,
    fit_for_primary_goal: false,
    fit_reasons: [
      "Supports one of your secondary goals",
      "Aligned with your evidence priority",
    ],
    safety_summary: [
      "May interact with blood thinners — verify with your doctor",
      "Standard caution: take with food",
    ],
    evidence_summary: ["Solid evidence base with minor gaps", "Trust score: 82/100"],
    tradeoffs: ["Stronger evidence but higher cost"],
  },
  {
    product_id: 108,
    product_name: "CoQ10 Ubiquinol 100mg",
    product_trust_score: 81,
    final_rank_score: 0.66,
    fit_for_primary_goal: false,
    fit_reasons: [
      "Matches an adjacent goal of yours",
      "Strong safety profile",
    ],
    safety_summary: ["No safety flags based on your inputs"],
    evidence_summary: ["Moderate evidence base", "Trust score: 81/100"],
    tradeoffs: ["Lower value than alternatives at this evidence level"],
  },
];

export const MOCK_FILTERED_FOR_SAFETY: FilteredForSafety = {
  excluded_products_count: 18,
  top_reasons: [
    { reason: "DIET_DAIRY_FREE", count: 6 },
    { reason: "MED_BLOOD_THINNERS", count: 4 },
    { reason: "LIFE_STAGE_PREGNANCY", count: 3 },
    { reason: "DIET_VEGAN", count: 3 },
    { reason: "AGE_TOO_YOUNG", count: 2 },
  ],
};

export const DEFAULT_USER_PROFILE: UserProfile = {
  persona_type: "self",
  age_band: "31_50",
  primary_goal: "sleep",
  secondary_goals: ["energy"],
  pregnant_or_nursing: false,
  medication_classes: ["none"],
  dietary_preferences: ["no_restrictions"],
  priorities: { safety: 4, evidence: 4, value: 3, brand: 2 },
};

export const MOCK_DATASET_VERSION = "ds_2026_05_05_001";
