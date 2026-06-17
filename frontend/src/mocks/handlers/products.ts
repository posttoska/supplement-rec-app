import { http, HttpResponse } from "msw";
import { MOCK_PRODUCTS, MOCK_PRODUCT_DETAILS } from "../fixtures/products";

function parseIntParam(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

export const productHandlers = [
  // GET /v1/products?category=...&min_score=...&sort=...&limit=...&offset=...
  http.get("/v1/products", ({ request }) => {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const minScore = parseIntParam(url.searchParams.get("min_score"), 0);
    const sort = url.searchParams.get("sort") ?? "trust_score";
    const limit = parseIntParam(url.searchParams.get("limit"), 20);
    const offset = parseIntParam(url.searchParams.get("offset"), 0);

    let items = MOCK_PRODUCTS.slice();
    if (category) {
      items = items.filter(
        (p) =>
          p.category_primary_flag === category ||
          p.category_sub_flag === category,
      );
    }
    if (minScore > 0) {
      items = items.filter((p) => (p.trust_score ?? 0) >= minScore);
    }
    if (sort === "trust_score") {
      items.sort((a, b) => (b.trust_score ?? 0) - (a.trust_score ?? 0));
    } else if (sort === "price") {
      items.sort((a, b) => (a.price_per_serving ?? 0) - (b.price_per_serving ?? 0));
    } else if (sort === "evidence_score") {
      items.sort((a, b) => (b.evidence_score ?? 0) - (a.evidence_score ?? 0));
    }

    const total = items.length;
    const page = items.slice(offset, offset + limit);
    return HttpResponse.json({ items: page, total, limit, offset }, { status: 200 });
  }),

  // GET /v1/products/:id
  http.get("/v1/products/:product_id", ({ params }) => {
    const id = parseInt(params.product_id as string, 10);
    const detail = MOCK_PRODUCT_DETAILS[id];
    if (!detail) {
      return HttpResponse.json(
        {
          error: {
            code: "RECOMMENDATION_NOT_FOUND",
            message: "Product not found.",
          },
        },
        { status: 404 },
      );
    }
    return HttpResponse.json(detail, { status: 200 });
  }),
];
