import type { AuthResponse } from "@/lib/schemas";

/**
 * Mock auth fixture. Any signup/login attempt returns the same token + user.
 * The real Supabase Auth flow takes over on Day 2 (Hour 8).
 */

export function mockAuthResponse(email: string): AuthResponse {
  return {
    access_token: "mock_jwt_" + btoa(email).replace(/=+$/, ""),
    user: {
      user_id: "usr_mock_" + btoa(email).slice(0, 8).replace(/=+$/, ""),
      email,
    },
  };
}
