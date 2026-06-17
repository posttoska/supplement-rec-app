/**
 * PRD §18 authoritative error code catalogue + a few API-level extras.
 *
 * Every error response from the API uses one of these codes. The frontend
 * maps the code to a user-facing message via ERROR_MESSAGES below.
 */

export const ERROR_CODES = [
  // PRD §18 validation codes (422)
  "REQUIRED",
  "ENUM_INVALID",
  "RANGE",
  "TYPE_INVALID",
  "MUTEX_VIOLATION",
  "MAX_SELECTIONS_EXCEEDED",
  "DUPLICATE_WITH_PRIMARY",
  "GUARDIAN_CONFIRM_REQUIRED",
  "TEXT_LENGTH_OUT_OF_RANGE",
  // Auth + resource (401 / 404)
  "AUTH_REQUIRED",
  "SESSION_NOT_FOUND",
  "RECOMMENDATION_NOT_FOUND",
  "INVALID_CREDENTIALS",
  // Throttling + catch-all
  "RATE_LIMITED",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/**
 * Plain-English messages shown to the user when an API call fails. The API
 * may also send its own `message` field — if it does, prefer that; this is the
 * fallback for unknown / missing messages.
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  REQUIRED: "This field is required.",
  ENUM_INVALID: "Please pick a valid option.",
  RANGE: "Value is outside the allowed range.",
  TYPE_INVALID: "That value isn't the right type.",
  MUTEX_VIOLATION: "Those options can't be combined.",
  MAX_SELECTIONS_EXCEEDED: "You've selected too many options.",
  DUPLICATE_WITH_PRIMARY: "Secondary goals can't repeat your primary goal.",
  GUARDIAN_CONFIRM_REQUIRED: "Please confirm you're a parent or legal guardian.",
  TEXT_LENGTH_OUT_OF_RANGE: "Please keep this between 3 and 80 characters.",
  AUTH_REQUIRED: "Please log in to view your results.",
  SESSION_NOT_FOUND: "We couldn't find that survey session.",
  RECOMMENDATION_NOT_FOUND: "We couldn't find that recommendation.",
  INVALID_CREDENTIALS: "Email or password is incorrect.",
  RATE_LIMITED: "Too many requests — please wait a moment and try again.",
  INTERNAL_ERROR: "Something went wrong on our end. Please try again.",
};

export function messageFor(code: ErrorCode, fallback?: string): string {
  return ERROR_MESSAGES[code] ?? fallback ?? "Something went wrong.";
}
