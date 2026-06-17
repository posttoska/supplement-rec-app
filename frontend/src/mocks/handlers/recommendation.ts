import { http, HttpResponse } from "msw";
import { getRecommendation } from "../store";

/**
 * GET /v1/recommendations/{id} — the gated endpoint.
 *
 *   - 200 (full payload) if the request carries an Authorization header
 *   - 401 (results_preview only) if unauthenticated — drives the auth gate UI
 *   - 404 if the recommendation_id is unknown
 *
 * api_plan §5.4. Frontend uses the 401 shape to render IMG6 with a "results
 * waiting" chip.
 */

export const recommendationHandlers = [
  http.get(
    "/v1/recommendations/:recommendation_id",
    ({ params, request }) => {
      const id = params.recommendation_id as string;
      const rec = getRecommendation(id);
      if (!rec) {
        return HttpResponse.json(
          {
            error: {
              code: "RECOMMENDATION_NOT_FOUND",
              message: "We couldn't find that recommendation.",
            },
          },
          { status: 404 },
        );
      }

      const auth = request.headers.get("Authorization");
      const hasToken = !!auth && auth.startsWith("Bearer ");

      if (!hasToken) {
        return HttpResponse.json(
          {
            error: {
              code: "AUTH_REQUIRED",
              message: "Please log in to view your full results.",
            },
            results_preview: {
              primary_goal: rec.user_profile.primary_goal,
              eligible_products_count: 42,
            },
          },
          { status: 401 },
        );
      }

      return HttpResponse.json(rec, { status: 200 });
    },
  ),
];
