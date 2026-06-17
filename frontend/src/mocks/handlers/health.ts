import { http, HttpResponse } from "msw";

export const healthHandlers = [
  http.get("/", () =>
    HttpResponse.json({ message: "supplement-rec mock API ready" }),
  ),
  http.get("/health", () =>
    HttpResponse.json({ status: "healthy", mode: "mock" }),
  ),
];
