import { unstable_cache } from 'next/cache';
import { ALL_ACCESSIONS_SUBSET, getDatasetInfo } from '@/config/pca-location-config';
import { passportDataSelectFields, type PCAPassportData } from '@/config/table-and-filter-config';
import chalk from 'chalk';
import { parse } from "csv-parse/sync";

import { joinListFields, replaceNullsWithMissing } from '@/lib/dataProcessing'
import { GENOLINK_QUERY_URL, mergePassportByAccession, partitionGenolinkIds } from '@/lib/genolink-ids'
import type { LoadProgress, PCARow } from '@/lib/load-progress'
import { datasetCacheTags } from '@/lib/cache-tags'

/** A passport row as Genolink returns it, before it is merged with its PCA rows. */
type PassportRow = Omit<PCAPassportData, 'pca' | 'otherGenotypeIDs'> & { genotypeID: string | string[] };

/** Fetch options for the upstream file fetches. `noCache` bypasses the Next fetch cache entirely. */
function fileFetchOptions(noCache: boolean, tags: string[]): RequestInit {
  return noCache ? { cache: 'no-store' } : { next: { revalidate: 86400, tags } }; // one day in seconds, don't forget to align with cacheTimeoutSeconds
}

async function fetchAndParsePCAFile(PCAFileURL: string, noCache: boolean, tags: string[]): Promise<PCARow[]> {
  const response = await fetch(PCAFileURL, fileFetchOptions(noCache, tags));
  if (!response.ok) {
    const errorText = await response.text();
    console.log(chalk.red(`Error response: ${errorText.substring(0, 200)}`));
    throw new Error(`Failed to fetch PCA file ${PCAFileURL}: HTTP ${response.status}`);
  }
  const tsv = await response.text();
  const data: PCARow[] = parse(
    tsv,
    {
      columns: true,
      delimiter: '\t',
      skip_empty_lines: true
    }
  )
  return data
}

/**
 * Fetches a one-value-per-line PVE file (proportions for PC1, PC2, …).
 * Returns null on any failure so PCA loading is never blocked by a missing PVE file.
 */
async function fetchAndParsePveFile(pveFileUrl: string, noCache: boolean, tags: string[]): Promise<number[] | null> {
  try {
    const response = await fetch(pveFileUrl, fileFetchOptions(noCache, tags));
    if (!response.ok) {
      console.log(chalk.yellow(`⚠ PVE file fetch failed (${response.status}): ${pveFileUrl}`));
      return null;
    }
    const text = await response.text();
    const values = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => Number(line));

    if (values.length === 0 || values.some((v) => !Number.isFinite(v))) {
      console.log(chalk.yellow(`⚠ PVE file contained no valid numbers: ${pveFileUrl}`));
      return null;
    }
    return values;
  } catch (error) {
    console.log(chalk.yellow(`⚠ Failed to load PVE file: ${pveFileUrl}`), error);
    return null;
  }
}

type GenolinkPage = { content?: Record<string, unknown>[]; last?: boolean; totalPages?: number };

/** Fetches one page of passport data from Genolink for the given genotype IDs. */
async function fetchPassportPage(pageNum: number, ids: string[], selectFields: string, pageSize: number): Promise<GenolinkPage> {
  const queryParams = new URLSearchParams({
    select: selectFields,
    l: String(pageSize),
    p: String(pageNum),
  });
  const response = await fetch(`${GENOLINK_QUERY_URL}?${queryParams.toString()}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({ genotypeIds: ids }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.log(chalk.red(`Error fetching page ${pageNum}: HTTP ${response.status}`));
    console.log(chalk.red(`Error response: ${errorText.substring(0, 200)}`));
    throw new Error(`Failed to fetch page ${pageNum}: HTTP ${response.status} - ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Fetches all passport rows for one chunk of genotype IDs. Genolink looks up every ID in the body
 * on each request, so a request should only carry the IDs it wants rows for.
 * One page normally covers a chunk. If Genolink reports more, the rest are fetched too.
 */
export async function fetchPassportChunk(ids: string[], selectFields: string, pageSize: number): Promise<Record<string, unknown>[]> {
  const firstPage = await fetchPassportPage(0, ids, selectFields, pageSize);
  const totalPages = firstPage.last === false ? firstPage.totalPages ?? 1 : 1;
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(totalPages - 1, 0) }, (_, i) => fetchPassportPage(i + 1, ids, selectFields, pageSize))
  );
  return [firstPage, ...remainingPages].flatMap((page) => page.content ?? []);
}

export type FetchPCAPassportOptions = {
  /** Skip every cache layer (PCA/PVE file fetch cache and per-chunk unstable_cache). For performance testing. */
  noCache?: boolean;
  /** Called as each loading step starts and as each chunk of passport rows arrives. */
  onProgress?: (progress: LoadProgress) => void;
  /**
   * Called once the PCA files load, before any passport data is fetched. `rows` leaves out IDs
   * Genolink can't look up. `pve` is the proportion of variance explained per PC (index 0 = PC1),
   * or null if unavailable.
   */
  onPcaLoaded?: (rows: PCARow[], pve: number[] | null) => void;
};

export async function fetchPCAPassportData(
  PCAFile: string,
  subset: string = ALL_ACCESSIONS_SUBSET,
  { noCache = false, onProgress = () => {}, onPcaLoaded = () => {} }: FetchPCAPassportOptions = {},
): Promise<PCAPassportData[]> {
  try {
    const debug = chalk.blue;
    const overallStart = performance.now();

    // Fetch PCA data
    console.log(debug('Fetching PCA passport data for:'), PCAFile, subset, noCache ? chalk.magenta('(cache disabled)') : '');
    
    const fileInfo = getDatasetInfo(PCAFile, subset);
    if (!fileInfo) {
      throw new Error('Invalid PCA file');
    }

    // Shared by every cache entry for this dataset so the settings page can force a refresh
    const cacheTags = datasetCacheTags(PCAFile, subset);
    onProgress({ stage: 'pca-file' });

    const pcaStart = performance.now();
    const [PCAData, pve] = await Promise.all([
      fetchAndParsePCAFile(fileInfo.fileUrl, noCache, cacheTags),
      fileInfo.pveFileUrl ? fetchAndParsePveFile(fileInfo.pveFileUrl, noCache, cacheTags) : Promise.resolve(null),
    ]);
    console.log(debug(`PCA file loaded in ${((performance.now() - pcaStart) / 1000).toFixed(2)}s`));

    // Get genotype IDs. IDs Genolink can't parse would fail every page, so they're left out
    // (they'd have no passport data to merge with anyway).
    const { queryable: genotypeIds, unqueryable } = partitionGenolinkIds(PCAData.map((p) => p.IID));
    if (unqueryable.length > 0) {
      console.log(chalk.yellow(`⚠ Skipping ${unqueryable.length} non-AGG genotype IDs Genolink can't look up: ${unqueryable.join(', ')}`));
    }
    const unqueryableIds = new Set(unqueryable);
    onPcaLoaded(PCAData.filter((row) => !unqueryableIds.has(row.IID)), pve);

    const genotypeIdsPerRequest = 3000; // keep each response less than 2MB to enable nextJS caching
    const cacheTimeoutSeconds = 86400; // Cache timeout: 1 day (86400 seconds) - keep in sync with fileFetchOptions' revalidate above
    const totalSamples = genotypeIds.length;
    const idChunks = Array.from({ length: Math.ceil(totalSamples / genotypeIdsPerRequest) }, (_, i) =>
      genotypeIds.slice(i * genotypeIdsPerRequest, (i + 1) * genotypeIdsPerRequest)
    );
    const selectFields = passportDataSelectFields.join(',');
    
    console.log(debug(`Total samples requested: ${totalSamples}`));
    console.log(debug(`Total chunks to fetch: ${idChunks.length} of up to ${genotypeIdsPerRequest} IDs (in parallel)`));
    
    // Fetch all chunks concurrently. Each chunk is wrapped in unstable_cache for
    // POST request caching, unless caching is disabled for performance testing.
    // unstable_cache also keys on the arguments, so a changed ID list misses the cache.
    const passportStart = performance.now();
    let chunksDone = 0;
    let received = 0;
    onProgress({ stage: 'passport', chunksDone, totalChunks: idChunks.length, received, totalSamples });
    const chunks = await Promise.all(
      idChunks.map(async (ids, chunkIndex) => {
        const startTime = performance.now();

        const chunkRows = noCache
          ? await fetchPassportChunk(ids, selectFields, genotypeIdsPerRequest)
          : await unstable_cache(
              fetchPassportChunk,
              [`passport-data-${PCAFile}-${subset}-chunk-${chunkIndex}`],
              {
                revalidate: cacheTimeoutSeconds,
                tags: cacheTags
              }
            )(ids, selectFields, genotypeIdsPerRequest);

        const requestDuration = ((performance.now() - startTime) / 1000).toFixed(2);
        const chunkContent = chunkRows.map((item) => replaceNullsWithMissing(joinListFields(item)) as PassportRow);

        // Calculate chunk size in bytes
        const chunkSizeBytes = new Blob([JSON.stringify(chunkRows)]).size;
        const chunkSizeKB = (chunkSizeBytes / 1024).toFixed(2);
        const chunkSizeMB = (chunkSizeBytes / (1024 * 1024)).toFixed(2);

        chunksDone += 1;
        received += chunkContent.length;
        onProgress({ stage: 'passport', chunksDone, totalChunks: idChunks.length, received, totalSamples });

        console.log(chalk.green(`✓ Chunk ${chunkIndex + 1}/${idChunks.length} received: ${chunkContent.length} items for ${ids.length} IDs (${chunkSizeKB} KB / ${chunkSizeMB} MB) in ${requestDuration}s`));
        return chunkContent;
      })
    );
    const allPassportData = chunks.flat();
    console.log(debug(`Passport data fetched in ${((performance.now() - passportStart) / 1000).toFixed(2)}s`));
    
    console.log(debug(`All chunks fetched successfully. Total items: ${allPassportData.length}`));
    
    // Joined by accession, not genotype ID: Genolink returns one passport row per accession,
    // but an accession genotyped more than once has several PCA rows.
    onProgress({ stage: 'merging', totalSamples });
    const mergedData = mergePassportByAccession(allPassportData, PCAData);

    // The "successfully fetched" log above only reflects the raw passport API
    // response - it says nothing about whether the join (which produces what's
    // actually returned to the frontend) succeeded. Surface that here so a broken
    // join (e.g. an ID mismatch) can never look identical to a real success.
    const missingPassportCount = totalSamples - mergedData.length;
    if (mergedData.length === 0 && allPassportData.length > 0) {
      console.log(chalk.red(`✗ Merge produced 0 items from ${allPassportData.length} fetched passport records - no passport accession matched a PCA IID. Returning empty data to caller.`));
    } else if (missingPassportCount > 0) {
      console.log(chalk.yellow(`⚠ Samples without passport data: ${missingPassportCount} out of ${totalSamples}`));
    } else {
      console.log(chalk.green(`✓ All ${totalSamples} samples have passport data`));
    }
    console.log(debug(`Returning ${mergedData.length} merged items to caller (total ${((performance.now() - overallStart) / 1000).toFixed(2)}s)`));

    if (pve) {
      console.log(debug(`PVE loaded: ${pve.length} components`));
    }

    return mergedData;
  } catch (error) {
    console.error('Error fetching PCA passport data:', error);
    throw error;
  }
}
