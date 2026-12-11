import { reportClientError } from "@/lib/client-errors";

// Next.js passes render errors that no error boundary handles to these listeners too.
window.addEventListener("error", (event) => reportClientError(event.error ?? event.message, "uncaught"));
window.addEventListener("unhandledrejection", (event) => reportClientError(event.reason, "unhandled-rejection"));
