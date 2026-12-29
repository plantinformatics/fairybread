'use client';

import { useQueryState } from 'nuqs';
import { useState } from 'react';
import { searchParams } from '@/config/search-params';
import { useTheme } from '@/context/theme-context';
import { usePreferences } from '@/context/preferences-context';
import { usePcaData } from '@/context/pca-data-context';

import { PcaTable, type TableFiltered } from '@/components/data-explorer/pca-table';
import { PcaPlot } from "@/components/data-explorer/pca-plot";
import { PcaPlotToolbar } from "@/components/data-explorer/pca-plot-toolbar";
import { DEFAULT_PLOT_HEIGHT, ResizablePlotPanel } from '@/components/data-explorer/resizable-plot-panel';
import { CustomListConflictDialog } from '@/components/data-explorer/custom-list-conflict-dialog';
import BottomFooter from '@/components/bottom-footer';

export default function Page() {
  // `rawData` and `isLoading` come from the shared context — no local fetch needed.
  const { dataset, rawData, isLoading, loadProgress, hasLoadError, pve } = usePcaData();

  const [groupBy, setGroupBy] = useQueryState("groupBy", searchParams.groupBy);
  const { palette, resizablePlot } = usePreferences();
  const { isDark: isDarkMode } = useTheme();

  const [chartSelection, setChartSelection] = useState<{ IID: string[] }>({
    IID: [] 
  });
  const [tableFiltered, setTableFiltered] = useState<TableFiltered>({
    IID: [],
    hasActiveFilter: false,
  });
  const [selectionRevision, setSelectionRevision] = useState(0);
  const clearSelection = () => {
    setChartSelection({ IID: [] });
    setSelectionRevision((revision) => revision + 1);
  };

  // A selection only makes sense for the dataset it was made in.
  const [selectionDataset, setSelectionDataset] = useState(dataset);
  if (dataset !== selectionDataset) {
    setSelectionDataset(dataset);
    clearSelection();
  }

  return (
    // pl-2 is used to bring the plot and table in line with the start of the icon
    <div className="w-full min-w-0 pl-2"> 
      <PcaPlotToolbar
        groupBy={groupBy}
        setGroupBy={setGroupBy}
        selectedCount={chartSelection.IID.length}
        onClearSelection={clearSelection}
      />
      <PlotPanel resizable={resizablePlot}>
        <PcaPlot
        rawData={rawData}
        isLoading={isLoading}
        loadProgress={loadProgress}
        hasLoadError={hasLoadError}
        groupBy={groupBy}
        setChartSelection={setChartSelection}
        tableFiltered={tableFiltered}
        selectionRevision={selectionRevision}
        isDarkMode={isDarkMode}
        palette={palette}
        pve={pve}
        />
      </PlotPanel>
      <PcaTable
      rawData={rawData} 
      isLoading={isLoading}
      groupBy={groupBy}
      setGroupBy={setGroupBy}
      chartSelection={chartSelection}
      setTableFiltered={setTableFiltered} 
      />
      <BottomFooter></BottomFooter>
      <CustomListConflictDialog isPlotReady={!isLoading && rawData.length > 0} />
    </div>
  );
}

/** Drag-to-resize panel when enabled in settings, otherwise a fixed default height. */
function PlotPanel({ resizable, children }: { resizable: boolean; children: React.ReactNode }) {
  if (resizable) return <ResizablePlotPanel>{children}</ResizablePlotPanel>;
  return <div className="w-full min-w-0" style={{ height: DEFAULT_PLOT_HEIGHT }}>{children}</div>;
}
