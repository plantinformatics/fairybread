import { NextRequest, NextResponse } from 'next/server';
import { fetchPCAPassportData } from '@/lib/fetchPCAPassportData';
import { ALL_ACCESSIONS_SUBSET } from '@/config/pca-location-config';
import { createCancellableStream } from '@/lib/cancellable-stream';
import type { PcaDataStreamEvent } from '@/lib/load-progress';

/**
 * Streams NDJSON: `progress` events while loading, a `pca` event once the plot coordinates are
 * ready, then one `result` or `error`.
 * Errors after the stream opens can't change the HTTP status, so they're sent as an event.
 */
export async function GET(request: NextRequest) {
  const file = request.nextUrl.searchParams.get('file');
  const subset = request.nextUrl.searchParams.get('subset') ?? ALL_ACCESSIONS_SUBSET;
  // ?nocache=1 bypasses every server cache layer so load times can be measured cold
  const noCache = ['1', 'true'].includes(request.nextUrl.searchParams.get('nocache') ?? '');

  if (!file) {
    return NextResponse.json(
      { error: 'Missing required query param: file' },
      { status: 400 },
    );
  }

  const encoder = new TextEncoder();
  const stream = createCancellableStream(async (write) => {
    const send = (event: PcaDataStreamEvent) => write(encoder.encode(JSON.stringify(event) + '\n'));

    try {
      const mergedRows = await fetchPCAPassportData(file, subset, {
        noCache,
        onProgress: (progress) => send({ type: 'progress', progress }),
        onPcaLoaded: (rows, pve) => send({ type: 'pca', rows, pve }),
      });
      // JSON.stringify drops undefined, so the PCA rows already sent aren't sent twice
      const data = mergedRows.map((row) => ({ ...row, pca: undefined }));
      const resultLine = encoder.encode(JSON.stringify({ type: 'result', data } satisfies PcaDataStreamEvent) + '\n');
      send({ type: 'progress', progress: { stage: 'downloading', receivedBytes: 0, totalBytes: resultLine.byteLength } });
      write(resultLine);
    } catch (error) {
      console.error(`Error in /api/pca-passport-data (${file}, ${subset}):`, error);
      send({ type: 'error', error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      // no-transform stops response compression from buffering progress events
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
