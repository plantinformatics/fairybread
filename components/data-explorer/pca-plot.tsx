import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton";
import { useCallback, useEffect, useRef, useMemo } from "react";
import type { PlotSelectionEvent } from "plotly.js";

import { buildGroupedEntries, createPlotData, separateUnmatched, TEXT_FILTER_GROUP_BY } from "@/lib/dataProcessing";
import { chartConfig, buildChartLayout } from "@/config/chart-config";
import { groupByLabel, type PCAPassportData } from "@/config/table-and-filter-config";
import type { TableFiltered } from "@/components/data-explorer/pca-table";
import { DataLoadError } from "@/components/data-load-error";
import { LoadingOverlay } from "@/components/data-explorer/pca-plot-loading-overlay";
import { usePcaData } from "@/context/pca-data-context";
import { usePreferences } from "@/context/preferences-context";
import { trackEvent } from "@/lib/analytics";
import type { LoadProgress } from "@/lib/load-progress";

const Plot = dynamic(() => import("react-plotly.js"), {
  ssr: false,
  loading: () => <Skeleton className="w-full h-full rounded-xl" /> // unlikely to be used because data load is longer
})


export function PcaPlot({
  rawData, 
  isLoading,
  loadProgress = null,
  hasLoadError,
  groupBy, 
  setChartSelection, 
  tableFiltered, 
  selectionRevision,
  isDarkMode, 
  palette,
  pve = null,
}:{ 
  rawData: PCAPassportData[];
  isLoading: boolean;
  loadProgress?: LoadProgress | null;
  hasLoadError: boolean;
  groupBy: string;
  setChartSelection: React.Dispatch<React.SetStateAction<{ IID: string[] }>>;
  tableFiltered: TableFiltered;
  /** Changing this clears the selection drawn on the plot. */
  selectionRevision: number;
  isDarkMode: boolean;
  palette: string;
  pve?: number[] | null;
}) 
{
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resizeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { pcAxes, squarePlot } = usePreferences();
  const { dataset } = usePcaData();

  // react-plotly.js's `useResizeHandler` only reacts to `window` resize
  // events, so dragging the resizable panel handle (which resizes this
  // container without resizing the window) never triggers a redraw.
  // Watch the container itself and nudge Plotly to resize, debounced so we
  // don't thrash the chart while the user is actively dragging the handle.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (resizeDebounceRef.current) clearTimeout(resizeDebounceRef.current);
      resizeDebounceRef.current = setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
      }, 150);
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      if (resizeDebounceRef.current) clearTimeout(resizeDebounceRef.current);
    };
  }, []);

  const data = useMemo(() => {
    const groups = buildGroupedEntries(rawData, groupBy, tableFiltered.IID);
    const showsUnmatched = tableFiltered.hasActiveFilter && groupBy !== TEXT_FILTER_GROUP_BY;
    return createPlotData(showsUnmatched ? separateUnmatched(groups, tableFiltered.IID) : groups, {
      groupBy,
      groupByLabel: groupByLabel(groupBy),
      pcAxes,
      palette,
    });
  }, [rawData, groupBy, tableFiltered, pcAxes, palette]);


  // Used because dark mode needs to be an explicit theme change for plotly
  const dynamicLayout = useMemo(() => {
    return {
      ...buildChartLayout(isDarkMode, pcAxes, pve, squarePlot),
      selectionrevision: `selection-${selectionRevision}`,
    };
  }, [isDarkMode, pcAxes, pve, squarePlot, selectionRevision]);

  const handleSelected = useCallback((eventData: Readonly<PlotSelectionEvent>) => {
    if (eventData?.points?.length > 0) {
      const selectedIDs = eventData.points.map((point) => point.text);
      trackEvent('plot_selection_made', { dataset, group_by: groupBy });
      setChartSelection((prev) => ({ ...prev, IID: selectedIDs }));
    } else {
      setChartSelection((prev) => ({ ...prev, IID: [] }));
    }
  }, [setChartSelection, dataset, groupBy]);

  const isPlotLoading = isLoading;

  return (
      <div ref={containerRef} className="relative w-full h-full min-w-0 overflow-hidden box-border">
        {isPlotLoading && <LoadingOverlay message="Loading plot..." progress={isLoading ? loadProgress : null} />}
        {hasLoadError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background p-4">
            <DataLoadError />
          </div>
        )}
        <Plot
          data={data}
          layout={dynamicLayout}
          config={chartConfig}
          useResizeHandler={true}
          style={{ width: "100%", height: "100%" }}
          onSelected={handleSelected}
        />
    </div>
  )
}