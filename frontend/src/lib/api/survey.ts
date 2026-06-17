import { apiGet, apiPost, apiPatch } from "./client";
import type {
  CreateSessionRequest,
  CreateSessionResponse,
  PatchSessionResponse,
  SurveySession,
  Step1Patch,
  Step2Patch,
  Step3Patch,
  Step4Patch,
} from "@/lib/schemas";

export type StepPatch = Step1Patch | Step2Patch | Step3Patch | Step4Patch;

export async function createSession(
  req: CreateSessionRequest,
): Promise<CreateSessionResponse> {
  const res = await apiPost<CreateSessionResponse>("/v1/survey-sessions", req);
  return res.data;
}

export class SessionNotFoundError extends Error {
  constructor(public sessionId: string) {
    super(`Survey session ${sessionId} not found`);
    this.name = "SessionNotFoundError";
  }
}

export async function getSession(sessionId: string): Promise<SurveySession> {
  const res = await apiGet<{ session?: SurveySession; error?: { code: string } }>(
    `/v1/survey-sessions/${sessionId}`,
  );
  if (res.status === 404 || res.data.error?.code === "SESSION_NOT_FOUND") {
    throw new SessionNotFoundError(sessionId);
  }
  if (res.status < 200 || res.status >= 300 || !res.data.session) {
    throw new Error(
      `Failed to fetch survey session (status ${res.status})`,
    );
  }
  return res.data.session;
}

/**
 * Patch one step. Returns either the updated session (200) or the validation
 * error payload (422) — callers should check `res.status`.
 */
export async function patchStep(
  sessionId: string,
  patch: StepPatch,
): Promise<{ ok: true; data: PatchSessionResponse } | { ok: false; status: number; body: unknown }> {
  const res = await apiPatch<PatchSessionResponse>(
    `/v1/survey-sessions/${sessionId}`,
    patch,
  );
  if (res.status >= 200 && res.status < 300) {
    return { ok: true, data: res.data };
  }
  return { ok: false, status: res.status, body: res.data };
}
