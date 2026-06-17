import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser } from "@/lib/schemas";

type AuthStore = {
  /** Bearer token attached to every API request. Null when logged out. */
  token: string | null;
  /** The current authenticated user. Null when logged out. */
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  clear: () => void;
};

/**
 * Persists the auth token + user to localStorage so a refresh keeps the user
 * logged in. The axios client reads `token` via `getState()` on every request.
 */
export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      clear: () => set({ token: null, user: null }),
    }),
    { name: "supplement-rec:auth" },
  ),
);

/** Convenience selector — `useAuthStore` re-renders on token changes. */
export const useIsAuthenticated = () =>
  useAuthStore((s) => s.token !== null);
