import { track } from '@vercel/analytics';

import type { Filter } from '@/components/reui/filters';
import { ALL_ACCESSIONS_SUBSET, PCAFileInfo, getSubsetNames } from '@/config/pca-location-config';
import { hasFilterInput } from '@/lib/filter-engine';

/**
 * Every custom event sent to Vercel Web Analytics. Vercel Pro allows 2 properties per event and only
 * counts events (no averages), so numbers are sent as buckets, e.g. `under 3s`.
 */
type AnalyticsEvents = {
  /** A dataset finished loading, failed to load, or was abandoned before it finished. */
  dataset_load: { dataset: string; result: LoadResult };
  /** The table was exported to CSV. */
  data_exported: { dataset: string; scope: ExportScope };
  /** A link to an accession or source dataset was opened. */
  source_opened: { dataset: string; destination: SourceDestination };
  /** A table filter was given a value. `result` covers all the active filters combined. */
  filter_applied: { field: string; result: 'matches' | 'no matches' };
  /** A custom list was parsed against the loaded dataset. */
  custom_list_parsed: { dataset: string; match: ListMatch };
  /** Points were selected on the plot. */
  plot_selection_made: { dataset: string; group_by: string };
};

export type LoadResult = 'under 3s' | '3-10s' | 'over 10s' | 'empty' | 'failed' | 'abandoned';
export type ExportScope = 'all' | 'filtered' | 'plot selection' | 'filtered plot selection';
export type SourceDestination = 'Genesys' | 'Accession DOI' | 'Dataset DOI';
export type ListMatch = 'all' | 'some' | 'none';

export function trackEvent<Name extends keyof AnalyticsEvents>(name: Name, properties: AnalyticsEvents[Name]): void {
  track(name, properties);
}

/** Readable name for a crop + subset. Both come from the URL, so unknown values are grouped together. */
export function datasetName(crop: string, subset: string): string {
  if (!PCAFileInfo.has(crop)) return 'Unknown';
  return `${crop} - ${getSubsetNames(crop).includes(subset) ? subset : ALL_ACCESSIONS_SUBSET}`;
}

export function loadDurationBucket(durationMs: number): LoadResult {
  if (durationMs < 3_000) return 'under 3s';
  return durationMs < 10_000 ? '3-10s' : 'over 10s';
}

export function exportScope(filters: Filter[], hasPlotSelection: boolean): ExportScope {
  const isFiltered = filters.some(hasFilterInput);
  if (hasPlotSelection) return isFiltered ? 'filtered plot selection' : 'plot selection';
  return isFiltered ? 'filtered' : 'all';
}

export function listMatch(matchedCount: number, unmatchedCount: number): ListMatch {
  if (matchedCount === 0) return 'none';
  return unmatchedCount === 0 ? 'all' : 'some';
}

/** The filters with a value that are new or changed since `previous`. */
export function newlyAppliedFilters(previous: Filter[], current: Filter[]): Filter[] {
  const signature = ({ field, operator, values }: Filter) => JSON.stringify([field, operator, values]);
  const seen = new Set(previous.map(signature));
  return current.filter((filter) => hasFilterInput(filter) && !seen.has(signature(filter)));
}
