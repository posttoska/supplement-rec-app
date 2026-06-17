import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSession,
  getSession,
  patchStep,
  SessionNotFoundError,
  type StepPatch,
} from "@/lib/api/survey";
import { useSurveyStore } from "@/lib/stores/survey";

/**
 * Ensures there's an active survey session.
 *
 * Flow:
 *   1. If localStorage has no sessionId, create a fresh one.
 *   2. If localStorage has a sessionId but the server says it's gone (404 →
 *      SessionNotFoundError, e.g. mock state was wiped on a page refresh),
 *      clear the stale ID and create a fresh one.
 *   3. Both create paths are StrictMode-guarded so we never double-create.
 */
export function useEnsureSurveySession() {
  const sessionId = useSurveyStore((s) => s.sessionId);
  const setSessionId = useSurveyStore((s) => s.setSessionId);
  const queryClient = useQueryClient();
  const initialized = useRef(false);

  const createMutation = useMutation({
    mutationFn: createSession,
    onSuccess: (data) => {
      setSessionId(data.session.session_id);
      queryClient.setQueryData(["survey", data.session.session_id], data.session);
    },
  });

  const sessionQuery = useQuery({
    queryKey: ["survey", sessionId],
    queryFn: () => getSession(sessionId!),
    enabled: !!sessionId,
    retry: false,
  });

  // Trigger create either on first mount with no session, OR after we detect
  // the stored session ID points at a vanished session (404).
  useEffect(() => {
    if (initialized.current || createMutation.isPending) return;

    const noSession = !sessionId;
    const staleSession =
      !!sessionId &&
      sessionQuery.isError &&
      sessionQuery.error instanceof SessionNotFoundError;

    if (!noSession && !staleSession) return;

    initialized.current = true;
    if (staleSession) {
      // Clear the dead ID before creating a new one so the localStorage state
      // stays consistent in the brief window before onSuccess fires.
      setSessionId(null);
    }
    createMutation.mutate({
      entry_point: "frontend_survey",
      locale: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  }, [
    sessionId,
    sessionQuery.isError,
    sessionQuery.error,
    createMutation,
    setSessionId,
  ]);

  // We're loading whenever:
  //   - no session ID yet (createMutation in flight), or
  //   - we have an ID, the query is still fetching, AND we haven't errored.
  const isLoading =
    !sessionId ||
    (sessionQuery.isLoading && !sessionQuery.isError) ||
    createMutation.isPending;

  return {
    sessionId,
    session: sessionQuery.data,
    isLoading,
    // Only surface errors that aren't the "stale session, recovering" case.
    isError:
      sessionQuery.isError &&
      !(sessionQuery.error instanceof SessionNotFoundError),
    error: sessionQuery.error,
  };
}

/**
 * Mutation hook to patch a single step. Cache for the session is invalidated
 * + repopulated automatically.
 */
export function usePatchStep(sessionId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patch: StepPatch) => {
      if (!sessionId) throw new Error("No active survey session");
      return patchStep(sessionId, patch);
    },
    onSuccess: (result) => {
      if (!result.ok || !sessionId) return;
      queryClient.setQueryData(["survey", sessionId], result.data.session);
    },
  });
}
