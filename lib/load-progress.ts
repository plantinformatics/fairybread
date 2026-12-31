/**
 * Progress reporting for the PCA passport data load.
 *
 * `/api/pca-passport-data` streams newline-delimited JSON (NDJSON): `progress` events while the
 * server works, one `pca` event with the plot coordinates, then a single `result` or `error`.
 * The client turns each progress event into the text shown on the plot spinner.
 */

import type { PCAPassportData } from '@/config/table-and-filter-config';

export type LoadProgress =
  | { stage: 'pca-file' }
  | { stage: 'passport'; chunksDone: number; totalChunks: number; received: number; totalSamples: number }
  | { stage: 'merging'; totalSamples: number }
  | { stage: 'downloading'; receivedBytes: number; totalBytes: number };

export type PCARow = PCAPassportData['pca'];
export type PassportOnlyRow = Omit<PCAPassportData, 'pca'>;

export type PcaDataStreamEvent =
  | { type: 'progress'; progress: LoadProgress }
  /** PCA rows, sent before the passport data so the plot can be drawn early. */
  | { type: 'pca'; rows: PCARow[]; pve: number[] | null }
  /** Rows without their `pca`, which the client already has. See `attachPcaRows`. */
  | { type: 'result'; data: PassportOnlyRow[] }
  | { type: 'error'; error: string };

export const LOAD_STAGE_COUNT = 4;

export type LoadProgressDescription = {
  step: number;
  title: string;
  detail?: string;
  /** 0–1 completion of the current step, when it can be measured. */
  fraction?: number;
};

const formatCount = (n: number) => n.toLocaleString('en-US');
const formatMB = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1);

export function describeLoadProgress(progress: LoadProgress): LoadProgressDescription {
  switch (progress.stage) {
    case 'pca-file':
      return { step: 1, title: 'Fetching PCA file' };
    case 'passport':
      return {
        step: 2,
        title: `Fetching passport data from Genolink (${progress.chunksDone} of ${progress.totalChunks} batches received)`,
        detail: `${formatCount(progress.received)} of ${formatCount(progress.totalSamples)} accessions received. Uncached requests can take a few minutes.`,
        fraction: progress.totalChunks > 0 ? progress.chunksDone / progress.totalChunks : undefined,
      };
    case 'merging':
      return { step: 3, title: `Merging passport and PCA data for ${formatCount(progress.totalSamples)} accessions` };
    case 'downloading':
      return {
        step: 4,
        title: 'Downloading data',
        detail: `${formatMB(progress.receivedBytes)} of ${formatMB(progress.totalBytes)} MB`,
        fraction: progress.totalBytes > 0 ? Math.min(progress.receivedBytes / progress.totalBytes, 1) : undefined,
      };
  }
}

/** Puts the PCA rows sent in the `pca` event back onto the passport rows from the `result` event. */
export function attachPcaRows(rows: PassportOnlyRow[], pcaRows: PCARow[]): PCAPassportData[] {
  const pcaById = new Map(pcaRows.map((pca) => [pca.IID, pca]));
  return rows.flatMap((row) => {
    const pca = pcaById.get(row.genotypeID);
    return pca ? [{ ...row, pca }] : [];
  });
}

/** Splits buffered NDJSON text into complete lines plus the trailing partial line. */
export function splitNdjsonLines(buffer: string): { lines: string[]; rest: string } {
  const parts = buffer.split('\n');
  const rest = parts.pop() ?? '';
  return { lines: parts.filter((line) => line.trim().length > 0), rest };
}
