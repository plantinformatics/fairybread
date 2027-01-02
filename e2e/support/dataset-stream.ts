import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { PcaDataStreamEvent } from '@/lib/load-progress';
import { passportRows, pcaRows } from './dataset';

/** The parts of a dataset load a test can hold back. */
type Stage = 'pca' | 'result';

/**
 * Serves the same NDJSON events as `/api/pca-passport-data`. A real server rather than
 * `route.fulfill`, which can only send a whole response at once.
 */
export async function startDatasetStream() {
  const gates: Record<Stage, Promise<void>> = { pca: Promise.resolve(), result: Promise.resolve() };
  const totalSamples = pcaRows.length;

  const sendDataset = async (response: ServerResponse) => {
    const send = (event: PcaDataStreamEvent) => response.write(JSON.stringify(event) + '\n');
    response.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' });

    send({ type: 'progress', progress: { stage: 'pca-file' } });
    await gates.pca;
    send({ type: 'pca', rows: pcaRows, pve: [0.147, 0.062] });
    send({ type: 'progress', progress: { stage: 'passport', chunksDone: 0, totalChunks: 1, received: 0, totalSamples } });
    await gates.result;
    send({ type: 'progress', progress: { stage: 'passport', chunksDone: 1, totalChunks: 1, received: totalSamples, totalSamples } });
    send({ type: 'progress', progress: { stage: 'merging', totalSamples } });
    send({ type: 'result', data: passportRows });
    response.end();
  };

  const server = createServer((_request, response) => void sendDataset(response));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    /** Stops later loads just before `stage`, until the returned function is called. */
    holdBefore(stage: Stage): () => void {
      let release = () => {};
      gates[stage] = new Promise((resolve) => { release = resolve; });
      return release;
    },
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

export type DatasetStream = Awaited<ReturnType<typeof startDatasetStream>>;
