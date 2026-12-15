import { MAX_REPORT_LENGTH, parseClientErrorReport } from '@/lib/client-errors';

/** Writes errors reported by the browser (see `lib/client-errors.ts`) to the server logs. */
export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > MAX_REPORT_LENGTH) return new Response(null, { status: 413 });

  const report = parseClientErrorReport(body);
  if (!report) return new Response(null, { status: 400 });

  // JSON keeps the report on one log line.
  console.error('Browser error:', JSON.stringify(report));
  return new Response(null, { status: 204 });
}
