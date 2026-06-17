import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);

/**
 * Start MSW in the browser. Idempotent — calling twice is a no-op.
 *
 * Wired into src/main.tsx behind a feature flag (`USE_MOCKS` in lib/env.ts)
 * so we can flip MSW off on Day 2 Hour 9 without code changes.
 */
export async function startMocks(): Promise<void> {
  await worker.start({
    onUnhandledRequest: "bypass",
    serviceWorker: { url: "/mockServiceWorker.js" },
  });
}
