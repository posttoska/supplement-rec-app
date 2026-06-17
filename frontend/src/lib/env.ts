/**
 * Vite env vars surfaced as typed constants.
 *
 * Configurable via .env (committed) or .env.local (gitignored, per-developer):
 *   VITE_API_BASE   — base URL for the API. Empty = same origin (works with MSW).
 *   VITE_USE_MOCKS  — "true" enables MSW interception. Default: enabled in DEV.
 */

const env = import.meta.env;

/** API base URL. Empty string means "use relative paths — same origin." */
export const API_BASE: string = env.VITE_API_BASE ?? "";

/** Whether to start Mock Service Worker on app boot. */
export const USE_MOCKS: boolean =
  env.VITE_USE_MOCKS === undefined ? env.DEV : env.VITE_USE_MOCKS === "true";

/** Build a full URL for an API path. */
export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
