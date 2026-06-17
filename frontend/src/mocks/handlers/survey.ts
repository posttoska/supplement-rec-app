import { http, HttpResponse } from "msw";
import {
  CreateSessionRequestSchema,
  Step1PatchSchema,
  Step2PatchSchema,
  Step3PatchSchema,
  Step4PatchSchema,
} from "@/lib/schemas";
import {
  createSession,
  getSession,
  patchSession,
  computeRecommendation,
  exclusionCountsForSession,
  totalEligibleForSession,
  totalExcludedForSession,
  nowIso,
} from "../store";
import { MOCK_DATASET_VERSION } from "../fixtures/recommendation";

function notFound(code: string, message: string) {
  return HttpResponse.json({ error: { code, message } }, { status: 404 });
}

function badStep(message: string) {
  return HttpResponse.json(
    {
      validation: {
        is_valid: false,
        errors: [{ field: "step", code: "ENUM_INVALID", message }],
      },
    },
    { status: 422 },
  );
}

export const surveyHandlers = [
  // POST /v1/survey-sessions — create a fresh session
  http.post("/v1/survey-sessions", async ({ request }) => {
    const body = await request.json();
    const parsed = CreateSessionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return HttpResponse.json(
        {
          validation: {
            is_valid: false,
            errors: parsed.error.issues.map((i) => ({
              field: i.path.join(".") || "body",
              code: "TYPE_INVALID",
              message: i.message,
            })),
          },
        },
        { status: 422 },
      );
    }
    const session = createSession(parsed.data);
    return HttpResponse.json({ session }, { status: 201 });
  }),

  // GET /v1/survey-sessions/{id}
  http.get("/v1/survey-sessions/:session_id", ({ params }) => {
    const id = params.session_id as string;
    const session = getSession(id);
    if (!session) return notFound("SESSION_NOT_FOUND", "Session not found.");
    return HttpResponse.json({ session }, { status: 200 });
  }),

  // PATCH /v1/survey-sessions/{id} — discriminated by `step`
  http.patch("/v1/survey-sessions/:session_id", async ({ params, request }) => {
    const id = params.session_id as string;
    const session = getSession(id);
    if (!session) return notFound("SESSION_NOT_FOUND", "Session not found.");

    const body = (await request.json()) as { step?: number };
    if (!body || typeof body.step !== "number") {
      return badStep("Body must include a numeric `step` field.");
    }

    // Dispatch on step number to the right schema
    const schemaByStep = {
      1: Step1PatchSchema,
      2: Step2PatchSchema,
      3: Step3PatchSchema,
      4: Step4PatchSchema,
    } as const;
    const schema = schemaByStep[body.step as 1 | 2 | 3 | 4];
    if (!schema) {
      return badStep(`Unknown step: ${body.step}`);
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return HttpResponse.json(
        {
          session_id: id,
          validation: {
            is_valid: false,
            errors: parsed.error.issues.map((i) => ({
              field: i.path.join(".") || "body",
              code: classifyIssue(i.message),
              message: i.message,
            })),
          },
        },
        { status: 422 },
      );
    }

    const updated = patchSession(id, parsed.data);
    return HttpResponse.json(
      {
        session: updated,
        validation: { is_valid: true, errors: [] },
      },
      { status: 200 },
    );
  }),

  // POST /v1/survey-sessions/{id}/compute
  http.post("/v1/survey-sessions/:session_id/compute", ({ params }) => {
    const id = params.session_id as string;
    const session = getSession(id);
    if (!session) return notFound("SESSION_NOT_FOUND", "Session not found.");

    const rec = computeRecommendation(id);
    if (!rec) return notFound("SESSION_NOT_FOUND", "Session not found.");

    return HttpResponse.json(
      {
        recommendation: {
          recommendation_id: rec.recommendation_id,
          session_id: id,
          dataset_version: MOCK_DATASET_VERSION,
          eligible_products_count: totalEligibleForSession(id),
          excluded_products_count: totalExcludedForSession(id),
          exclusion_reason_counts: exclusionCountsForSession(id),
          created_at: nowIso(),
        },
      },
      { status: 200 },
    );
  }),
];

/**
 * Crude reason-code classifier — pulls the code out of the message we encoded
 * in zod's superRefine custom issues (e.g. "MUTEX_VIOLATION"). Falls back to
 * REQUIRED for anything we don't recognise.
 */
function classifyIssue(msg: string): string {
  const known = [
    "REQUIRED",
    "ENUM_INVALID",
    "RANGE",
    "TYPE_INVALID",
    "MUTEX_VIOLATION",
    "MAX_SELECTIONS_EXCEEDED",
    "DUPLICATE_WITH_PRIMARY",
    "GUARDIAN_CONFIRM_REQUIRED",
    "TEXT_LENGTH_OUT_OF_RANGE",
  ];
  for (const k of known) {
    if (msg.includes(k)) return k;
  }
  return "REQUIRED";
}
