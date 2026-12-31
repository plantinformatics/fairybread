import type { PlotData } from 'plotly.js';
import type { PcAxes } from '@/context/preferences-context';
import type { PCAPassportData } from '@/config/table-and-filter-config';
import type { PCARow } from '@/lib/load-progress';
import { chartColourPalettes } from '@/config/chart-config';

export type GroupedEntry = [string, PCAPassportData[]];

/** Group-by value that splits points by whether they match the table filters. */
export const TEXT_FILTER_GROUP_BY = "textFilter";
const MATCH_GROUP = "Match";
const NOT_MATCH_GROUP = "Not Match";
// Fixed rather than from the palette, so matches stand out in every palette and in both themes.
const MATCH_COLOR = "#F97316";
const NOT_MATCH_COLOR = "#9CA3AF";

/** Reads a passport field by its (dynamic) column id, e.g. the active group-by. */
function fieldValue(p: PCAPassportData, field: string): unknown {
  return (p as Record<string, unknown>)[field];
}

function toEntries(grouped: Partial<Record<string, PCAPassportData[]>>): GroupedEntry[] {
  return Object.entries(grouped).map(([key, items]): GroupedEntry => [key, items ?? []]);
}

export function extractSortAndFilter(
  PCAPassportData: PCAPassportData[],
  groupingValue: string,
  numberOfEntries: number,
): GroupedEntry[] {
    const groupedPCAPassport = Object.groupBy(PCAPassportData, (p) => String(fieldValue(p, groupingValue)));
    // extract null entries
    const missing = groupedPCAPassport["N/A"] || [];
    delete groupedPCAPassport["N/A"];
    const sorted = toEntries(groupedPCAPassport).sort((a, b) => b[1].length - a[1].length);
    // extract only the largest groups and assign the rest to the "Other" group
    const top = sorted.slice(0, numberOfEntries);
    const rest = sorted.slice(numberOfEntries).flatMap(([, arr]) => arr);
    // rebuild the array with the "Other" group and the null entries at the end
    return [...top, ["Other", rest], ["N/A", missing]];
  }

/**
 * Splits `rawData` into the same ordered groups used to build the plot's
 * traces, so other consumers (e.g. table row colouring) can stay in sync
 * with the plot's legend/colour order.
 */
export function buildGroupedEntries(
  rawData: PCAPassportData[],
  groupingValue: string,
  matchedGenotypeIDs: string[] = [],
  numberOfEntries: number = 15,
): GroupedEntry[] {
  if (groupingValue === TEXT_FILTER_GROUP_BY) {
    const matchedSet = new Set(matchedGenotypeIDs);
    const groupedData = Object.groupBy(
      rawData,
      (item) => (matchedSet.has(item.genotypeID) ? MATCH_GROUP : NOT_MATCH_GROUP),
    );
    return toEntries(groupedData);
  }
  return extractSortAndFilter(rawData, groupingValue, numberOfEntries);
}

/**
 * Moves rows missing from `matchedGenotypeIDs` out of their groups and into one trailing "Not Match"
 * group. Groups left empty are kept, so every group's position (and colour) stays the same.
 */
export function separateUnmatched(
  groupedEntries: GroupedEntry[],
  matchedGenotypeIDs: string[],
): GroupedEntry[] {
  const matchedSet = new Set(matchedGenotypeIDs);
  const unmatched: PCAPassportData[] = [];
  const matched = groupedEntries.map(([key, items]): GroupedEntry => [
    key,
    items.filter((item) => {
      const isMatch = matchedSet.has(item.genotypeID);
      if (!isMatch) unmatched.push(item);
      return isMatch;
    }),
  ]);
  return [...matched, [NOT_MATCH_GROUP, unmatched]];
}

/** Match and Not Match have fixed colours. Other groups take palette colours by position. */
function groupColor(key: string, index: number, colors: string[]): string | undefined {
  if (key === MATCH_GROUP) return MATCH_COLOR;
  if (key === NOT_MATCH_GROUP) return NOT_MATCH_COLOR;
  return colors[index % colors.length];
}

/**
 * Maps each row's `genotypeID` to the colour its group is assigned in the
 * PCA plot (same group order + palette, see `createPlotData`). Used to draw
 * colour swatches next to values in the active group-by / filtered column.
 */
export function buildRowColorMap(
  groupedEntries: GroupedEntry[],
  palette: string,
): Map<string, string> {
  const colors = chartColourPalettes.get(palette) || [];
  const colorMap = new Map<string, string>();

  groupedEntries.forEach(([key, items], index) => {
    const color = groupColor(key, index, colors);
    if (!color) return;
    for (const item of items) {
      colorMap.set(item.genotypeID, color);
    }
  });

  return colorMap;
}

/** Plotly puts trace uids in CSS selectors, so anything but letters and digits is replaced by its character code. */
function traceUid(groupBy: string, key: string): string {
  return `${groupBy}:${key}`.replace(/[^a-zA-Z0-9]/g, (char) => `_${char.charCodeAt(0)}_`);
}

export function createPlotData(
  groupedData: GroupedEntry[],
  { groupBy, groupByLabel, pcAxes, palette }: {
    groupBy: string;
    /** Readable name of the group-by column, shown when hovering a point. */
    groupByLabel: string;
    pcAxes: PcAxes;
    palette: string;
  },
): Partial<PlotData>[] {
    const { x: pcx, y: pcy, z: pcz } = pcAxes;
    const colors = chartColourPalettes.get(palette) || [];
    // Traces are drawn in array order, so Not Match goes first to stay behind everything else.
    // Z order manipulation is only supported in scatter not scattergl type
    // See https://github.com/plotly/plotly.js/pull/6918
    const traces = groupedData
      .map(([key, value], index) => ({ key, value, color: groupColor(key, index, colors) }))
      .filter(({ value }) => value.length > 0)
      .sort((a, b) => Number(b.key === NOT_MATCH_GROUP) - Number(a.key === NOT_MATCH_GROUP));

    return traces.map(({ key, value, color }) => {
      const isNotMatch = key === NOT_MATCH_GROUP;
      return {
        // Lets Plotly keep hidden legend groups and selected points with the right group when others come or go.
        uid: traceUid(groupBy, key),
        x: value.map((p) => p.pca[pcx]),
        y: value.map((p) => p.pca[pcy]),
        ...(pcz && { z: value.map((p) => p.pca[pcz]) }),
        text: value.map((p) => p.pca.IID),
        customdata: value.map((p) => [
          p.accessionName,
          String(fieldValue(p, groupBy) ?? "N/A"),
          p.otherGenotypeIDs ? `<b>Also genotyped as:</b> ${p.otherGenotypeIDs.join(", ")}<br>` : "",
        ]),
        name: (key.length < 20 ? key : key.substring(0, 17) + "...") + " (" + value.length + ")",
        opacity: key === MATCH_GROUP ? 0.8 : isNotMatch ? 0.3 : 0.5,
        // Drawn first but listed last in the legend (Plotly's default rank is 1000).
        legendrank: isNotMatch ? 1001 : 1000,
        mode: "markers" as const,
        type: pcz ? "scatter3d" as const : "scattergl" as const,
        marker: { size: pcz ? 3 : 5, color },
        hovertemplate:
        "<u><b>%{text}</b></u><br>" +
        "<b>Accession Name:</b> %{customdata[0]}<br>" +
        "%{customdata[2]}" +
        `<b>${pcx}:</b> %{x:.2f}<br>` +
        `<b>${pcy}:</b> %{y:.2f}<br>` +
        (pcz ? `<b>${pcz}:</b> %{z:.2f}<br>` : "") +
        (groupBy === TEXT_FILTER_GROUP_BY ? "" : `<b>${groupByLabel}:</b> %{customdata[1]}<br>`) +
        "<extra></extra>",
      }
    })
}

/** One grey trace of every PCA row, shown until the passport data needed for groups arrives. */
export function createPreviewPlotData(rows: PCARow[], { x, y, z }: PcAxes): Partial<PlotData>[] {
  return [{
    uid: "preview",
    x: rows.map((row) => row[x]),
    y: rows.map((row) => row[y]),
    ...(z && { z: rows.map((row) => row[z]) }),
    text: rows.map((row) => row.IID),
    showlegend: false,
    opacity: 0.5,
    mode: "markers" as const,
    type: z ? "scatter3d" as const : "scattergl" as const,
    marker: { size: z ? 3 : 5, color: NOT_MATCH_COLOR },
    hovertemplate: "<b>%{text}</b><extra></extra>",
  }];
}

/**
 * Joins top-level array values (e.g. Genolink's `subsets.title`, since an accession can belong
 * to several subsets) into one sorted "; "-separated string, so grouping, filtering and CSV
 * export can treat them like any other text field. Empty arrays become null.
 */
export function joinListFields(row: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(row).map(([key, val]) => [
      key,
      Array.isArray(val) ? (val.length ? [...val].sort().join('; ') : null) : val,
    ])
  );
}

/** Recursively replaces every null (in nested arrays and objects too) with "N/A". */
export function replaceNullsWithMissing(value: unknown): unknown {
  if (value === null) return 'N/A';

  if (Array.isArray(value)) {
    return value.map(replaceNullsWithMissing);
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [key, replaceNullsWithMissing(val)])
    );
  }

  return value;
}