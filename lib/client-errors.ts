/**
 * Browser error reporting. Errors are posted to `/api/client-errors`, which writes them to the
 * server logs so they show up alongside server errors in Vercel.
 */

export type ClientErrorReport = {
  /** Where the error was caught, e.g. `uncaught` or `data-load`. */
  source: string;
  message: string;
  stack: string;
  /** Path and query of the page the error happened on. */
  page: string;
};

/** Largest request body `/api/client-errors` accepts. A full report fits well within it. */
export const MAX_REPORT_LENGTH = 16_000;

const FIELD_LIMITS: Record<keyof ClientErrorReport, number> = {
  source: 50,
  message: 1000,
  stack: 4000,
  page: 1000,
};

/** Stops a repeating error (e.g. one thrown on every render) from flooding the logs. */
const MAX_REPORTS_PER_PAGE_LOAD = 10;

// Harmless browser noise, and errors from other sites' scripts that browsers strip of all detail.
const IGNORED_MESSAGES = [/^ResizeObserver loop/, /^Script error\.?$/];

const reportedErrors = new Set<string>();

/** Builds a report, or returns null when the error isn't the app's own and shouldn't be reported. */
export function buildClientErrorReport(error: unknown, source: string, page: string): ClientErrorReport | null {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const stack = error instanceof Error ? error.stack ?? '' : '';
  if (IGNORED_MESSAGES.some((pattern) => pattern.test(error instanceof Error ? error.message : message))) return null;
  if (stack.includes('-extension://')) return null;

  return {
    source: source.slice(0, FIELD_LIMITS.source),
    message: message.slice(0, FIELD_LIMITS.message),
    stack: stack.slice(0, FIELD_LIMITS.stack),
    page: page.slice(0, FIELD_LIMITS.page),
  };
}

/** Parses a posted report, or returns null if it isn't one. */
export function parseClientErrorReport(body: string): ClientErrorReport | null {
  try {
    const { source, message, stack, page } = JSON.parse(body);
    if (![source, message, stack, page].every((field) => typeof field === 'string')) return null;
    return { source, message, stack, page };
  } catch {
    return null;
  }
}

/** Reports an error from the browser, at most once per distinct error. Never throws. */
export function reportClientError(error: unknown, source: string): void {
  const report = buildClientErrorReport(error, source, window.location.pathname + window.location.search);
  if (!report) return;

  const key = `${report.message}\n${report.stack}`;
  if (reportedErrors.has(key) || reportedErrors.size >= MAX_REPORTS_PER_PAGE_LOAD) return;
  reportedErrors.add(key);

  // `keepalive` lets the report finish sending if the user leaves the page. A failed report is
  // dropped: rethrowing would be picked up as another unhandled error.
  fetch('/api/client-errors', {
    method: 'POST',
    body: JSON.stringify(report),
    keepalive: true,
  }).catch(() => {});
}
