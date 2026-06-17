import { http, HttpResponse } from "msw";
import { MOCK_CATEGORIES, MOCK_PRODUCTS } from "../fixtures/products";

export const categoryHandlers = [
  http.get("/v1/categories", () =>
    HttpResponse.json({ items: MOCK_CATEGORIES }, { status: 200 }),
  ),

  http.get("/v1/categories/:slug", ({ params }) => {
    const slug = params.slug as string;
    const category = MOCK_CATEGORIES.find((c) => c.slug === slug);
    if (!category) {
      return HttpResponse.json(
        {
          error: {
            code: "RECOMMENDATION_NOT_FOUND",
            message: "Category not found.",
          },
        },
        { status: 404 },
      );
    }
    // Return category + a small set of top products in that category
    const products = MOCK_PRODUCTS.filter(
      (p) =>
        p.category_primary_flag === slug || p.category_sub_flag === slug,
    ).slice(0, 5);
    return HttpResponse.json(
      { category, top_products: products },
      { status: 200 },
    );
  }),
];
