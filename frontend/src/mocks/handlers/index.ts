import { healthHandlers } from "./health";
import { authHandlers } from "./auth";
import { surveyHandlers } from "./survey";
import { recommendationHandlers } from "./recommendation";
import { productHandlers } from "./products";
import { categoryHandlers } from "./categories";

export const handlers = [
  ...healthHandlers,
  ...authHandlers,
  ...surveyHandlers,
  ...recommendationHandlers,
  ...productHandlers,
  ...categoryHandlers,
];
