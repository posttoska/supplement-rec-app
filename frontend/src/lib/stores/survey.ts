import { create } from "zustand";
import { persist } from "zustand/middleware";

type SurveyStore = {
  /** The currently-active survey session ID, or null if none has been created. */
  sessionId: string | null;
  setSessionId: (id: string | null) => void;
  reset: () => void;
};

/**
 * Persists the active survey session ID across page reloads in localStorage.
 * Lets the user refresh mid-wizard without losing their progress.
 */
export const useSurveyStore = create<SurveyStore>()(
  persist(
    (set) => ({
      sessionId: null,
      setSessionId: (id) => set({ sessionId: id }),
      reset: () => set({ sessionId: null }),
    }),
    { name: "supplement-rec:survey" },
  ),
);
