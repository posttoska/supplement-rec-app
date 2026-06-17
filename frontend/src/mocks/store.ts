import type {
  SurveySession,
  CreateSessionRequest,
  RecommendationResponse,
  ExclusionReasonCount,
} from "@/lib/schemas";
import {
  MOCK_RANKED_PRODUCTS,
  MOCK_FILTERED_FOR_SAFETY,
  DEFAULT_USER_PROFILE,
  MOCK_DATASET_VERSION,
} from "./fixtures/recommendation";

/**
 * In-memory mock backing store. Survives across requests within one browser
 * session — lost on hard refresh.
 *
 * This mimics what the Day 2 backend will persist in Postgres:
 *   - survey_sessions
 *   - recommendations (+ recommendation_products + recommendation_exclusions)
 */

const sessions = new Map<string, SurveySession>();
const recommendations = new Map<string, RecommendationResponse>();

let _idSeq = 0;
function randomId(prefix: string): string {
  // Browser-safe non-cryptographic-but-unique id — matches the shape
  // api_plan §13 specifies (e.g. "ssn_abc123def456").
  _idSeq++;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${_idSeq.toString(36)}${rand}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

// --- Sessions ---

export function createSession(req: CreateSessionRequest): SurveySession {
  const now = nowIso();
  const session: SurveySession = {
    session_id: randomId("ssn"),
    step: 1,
    locale: req.locale,
    timezone: req.timezone,
    created_at: now,
    updated_at: now,
  };
  sessions.set(session.session_id, session);
  return session;
}

export function getSession(id: string): SurveySession | undefined {
  return sessions.get(id);
}

/**
 * Merge incoming patch fields into the stored session. We accept a partial
 * SurveySession-shaped object and overlay it. The caller (handler) is
 * responsible for parsing the right Step{N}PatchSchema first.
 */
export function patchSession(
  id: string,
  patch: Partial<SurveySession>,
): SurveySession | undefined {
  const current = sessions.get(id);
  if (!current) return undefined;
  const updated: SurveySession = {
    ...current,
    ...patch,
    session_id: current.session_id, // immutable
    created_at: current.created_at, // immutable
    updated_at: nowIso(),
  };
  sessions.set(id, updated);
  return updated;
}

// --- Recommendations ---

/**
 * Build a fresh recommendation from a completed survey. Echoes the user's
 * actual answers into the user_profile; keeps the canned ranked_products list.
 */
export function computeRecommendation(sessionId: string): RecommendationResponse | undefined {
  const session = sessions.get(sessionId);
  if (!session) return undefined;

  const recommendationId = randomId("rec");
  const response: RecommendationResponse = {
    recommendation_id: recommendationId,
    user_profile: {
      persona_type: session.persona_type ?? DEFAULT_USER_PROFILE.persona_type,
      age_band: session.age_band ?? DEFAULT_USER_PROFILE.age_band,
      primary_goal: session.primary_goal ?? DEFAULT_USER_PROFILE.primary_goal,
      secondary_goals: session.secondary_goals ?? DEFAULT_USER_PROFILE.secondary_goals,
      pregnant_or_nursing:
        session.pregnant_or_nursing ?? DEFAULT_USER_PROFILE.pregnant_or_nursing,
      medication_classes:
        session.medication_classes ?? DEFAULT_USER_PROFILE.medication_classes,
      dietary_preferences:
        session.dietary_preferences ?? DEFAULT_USER_PROFILE.dietary_preferences,
      priorities: {
        safety: session.priority_safety ?? DEFAULT_USER_PROFILE.priorities.safety,
        evidence: session.priority_evidence ?? DEFAULT_USER_PROFILE.priorities.evidence,
        value: session.priority_value ?? DEFAULT_USER_PROFILE.priorities.value,
        brand: session.priority_brand ?? DEFAULT_USER_PROFILE.priorities.brand,
      },
    },
    ranked_products: MOCK_RANKED_PRODUCTS,
    filtered_for_safety: MOCK_FILTERED_FOR_SAFETY,
    metadata: {
      generated_at: nowIso(),
      dataset_version: MOCK_DATASET_VERSION,
    },
  };
  recommendations.set(recommendationId, response);
  return response;
}

export function getRecommendation(id: string): RecommendationResponse | undefined {
  return recommendations.get(id);
}

export function exclusionCountsForSession(sessionId: string): Record<string, number> {
  const session = sessions.get(sessionId);
  if (!session) return {};
  // Mirror the static fixture — handler code doesn't need to compute these.
  return MOCK_FILTERED_FOR_SAFETY.top_reasons.reduce<Record<string, number>>(
    (acc, r: ExclusionReasonCount) => {
      acc[r.reason] = r.count;
      return acc;
    },
    {},
  );
}

export function totalEligibleForSession(_sessionId: string): number {
  return 42; // matches the PRD §14.3 example
}

export function totalExcludedForSession(_sessionId: string): number {
  return MOCK_FILTERED_FOR_SAFETY.excluded_products_count;
}
