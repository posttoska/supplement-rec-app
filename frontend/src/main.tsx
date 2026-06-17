import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { USE_MOCKS } from "./lib/env";

async function bootstrap() {
  // Start Mock Service Worker before React mounts so the very first API
  // request is intercepted. Dynamic import keeps MSW out of the prod bundle.
  if (USE_MOCKS) {
    const { startMocks } = await import("./mocks/browser");
    await startMocks();
  }

  const rootEl = document.getElementById("root");
  if (!rootEl) throw new Error("#root element not found");

  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap();
