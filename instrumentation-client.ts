import posthog from "posthog-js";
import { reportClientError } from "@/lib/client-errors";

posthog.init(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN!, {
  api_host: "/ingest",
  ui_host: "https://us.posthog.com",
  defaults: "2026-01-30",
  capture_exceptions: true,
  debug: process.env.NODE_ENV === "development",
});

// Next.js passes render errors that no error boundary handles to these listeners too.
window.addEventListener("error", (event) => reportClientError(event.error ?? event.message, "uncaught"));
window.addEventListener("unhandledrejection", (event) => reportClientError(event.reason, "unhandled-rejection"));
