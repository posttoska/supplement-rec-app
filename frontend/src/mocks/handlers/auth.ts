import { http, HttpResponse } from "msw";
import { AuthRequestSchema } from "@/lib/schemas";
import { mockAuthResponse } from "../fixtures/auth";

/**
 * Auth handlers. Any well-formed signup/login succeeds — there's no real
 * credential check in the mock. The real Supabase Auth flow takes over Day 2.
 */

export const authHandlers = [
  http.post("/v1/auth/signup", async ({ request }) => {
    const body = await request.json();
    const parsed = AuthRequestSchema.safeParse(body);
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
    return HttpResponse.json(mockAuthResponse(parsed.data.email), { status: 200 });
  }),

  http.post("/v1/auth/login", async ({ request }) => {
    const body = await request.json();
    const parsed = AuthRequestSchema.safeParse(body);
    if (!parsed.success) {
      return HttpResponse.json(
        {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Email or password is incorrect.",
          },
        },
        { status: 400 },
      );
    }
    return HttpResponse.json(mockAuthResponse(parsed.data.email), { status: 200 });
  }),

  http.post("/v1/auth/logout", () =>
    HttpResponse.json({ ok: true }, { status: 200 }),
  ),
];
