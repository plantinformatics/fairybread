'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { DataGrid, DataGridContainer } from '@/components/reui/data-grid/data-grid';
import { DataGridPagination } from '@/components/reui/data-grid/data-grid-pagination';
import { DataGridTable } from '@/components/reui/data-grid/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';

import { columns, fields, PCAPassportData } from '@/config/table-and-filter-config';
import { useFilterAnalytics } from '@/hooks/use-filter-analytics';
import { useFilterGroupBy } from '@/hooks/use-filter-group-by';
import { useTableFilters } from '@/hooks/use-table-filters';
import { PcaTableToolbar } from '@/components/data-explorer/pca-table-toolbar';
import { useCustomList } from '@/context/custom-list-context';
import { CUSTOM_LIST_FILTER_KEY, serializeSearchParams } from '@/config/search-params';
import { usePcaData } from '@/context/pca-data-context';
import { usePreferences } from '@/context/preferences-context';
import { buildGroupedEntries, buildRowColorMap, TEXT_FILTER_GROUP_BY } from '@/lib/dataProcessing';
import { getColumnWidths } from '@/lib/column-widths';
import { hasFilterInput } from '@/lib/filter-engine';
import type { FilterFieldConfig } from '@/components/reui/filters';
import { ListChecks } from 'lucide-react';

/** The rows left in the table, by genotype ID, and whether a filter (not just a plot selection) narrowed them. */
export type TableFiltered = { IID: string[]; hasActiveFilter: boolean };

export function PcaTable({
  rawData,
  isLoading,
  chartSelection, 
  onClearSelection,
  setTableFiltered,
  groupBy,
  setGroupBy,
}:{
  rawData: PCAPassportData[],
  isLoading: boolean;
  chartSelection: { IID: string[] };
  onClearSelection: () => void;
  setTableFiltered: React.Dispatch<React.SetStateAction<TableFiltered>>;
  groupBy: string;
  setGroupBy: (value: string) => void | Promise<unknown>;
}) 
{
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  });
  const [columnOrder, setColumnOrder] = useState<string[]>(columns.map((column) => column.id as string));
  const [sorting, setSorting] = useState<SortingState>([{ id: 'Genotype ID', desc: false }]);
  const [tableData, setTableData] = useState<PCAPassportData[]>([])
  const router = useRouter();
  const { file, subset } = usePcaData();
  const { customList } = useCustomList();
  const { palette } = usePreferences();

  // Inject a "Custom List" filter option that is powered by the user's
  // current custom list. It filters rows by `genotypeID`. While the list is
  // empty, picking it opens the custom list page to add one instead.
  const fieldsWithCustomList = useMemo<FilterFieldConfig[]>(() => {
    const customListField: FilterFieldConfig = {
      key: CUSTOM_LIST_FILTER_KEY,
      label: "Custom List",
      icon: <ListChecks className="size-3.5" />,
      type: "multiselect",
      dataKey: "genotypeID",
      defaultOperator: "is_any_of",
      operators: [
        { value: "is_any_of", label: "is any of" },
        { value: "is_not_any_of", label: "is not any of" },
      ],
      options: customList.map((id) => ({ value: id, label: id })),
      defaultValues: customList,
      searchable: true,
      className: "w-56",
      ...(customList.length === 0 && {
        hint: "Add a list",
        onSelect: () => router.push(serializeSearchParams("/custom-list", { file, subset, groupBy })),
      }),
    };
    return [...fields, customListField];
  }, [customList, router, file, subset, groupBy]);

  const { filters, appliedFilters, filteredData, handleFiltersChange, clearFilters } =
  useTableFilters<PCAPassportData>({
    tableData,
    fields: fieldsWithCustomList,
    onFiltersChange: () => { // resert page to 0 when a filter is applied
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
  });

  useFilterAnalytics(appliedFilters, filteredData.length, !isLoading && rawData.length > 0);

  // Column accessorKeys that currently have a non-empty *applied* filter
  // (customList → genotypeID). Uses the debounced filters so colour-map
  // rebuilds stay in sync with the plot, not every keystroke.
  const activeFilterFields = useMemo(() => {
    const fields: string[] = [];
    for (const filter of appliedFilters) {
      if (!hasFilterInput(filter)) continue;
      fields.push(filter.field === CUSTOM_LIST_FILTER_KEY ? "genotypeID" : filter.field);
    }
    return fields;
  }, [appliedFilters]);

  // Per-column colour maps for the active group-by and any filtered columns.
  // When groupBy is "textFilter", filtered columns still get
  // value-based colours (rather than Match/Not Match) so the table dots stay useful.
  const columnColorMaps = useMemo(() => {
    const maps = new Map<string, Map<string, string>>();
    const fieldsToColor = new Set<string>(activeFilterFields);
    if (groupBy && groupBy !== TEXT_FILTER_GROUP_BY) {
      fieldsToColor.add(groupBy);
    }
    for (const field of fieldsToColor) {
      maps.set(field, buildRowColorMap(buildGroupedEntries(rawData, field), palette));
    }
    return maps;
  }, [activeFilterFields, groupBy, rawData, palette]);

  const columnSizing = useMemo(() => {
    const dottedColumns = columns.filter((column) => columnColorMaps.has(String(column.accessorKey)));
    return getColumnWidths(dottedColumns.map((column) => String(column.id)));
  }, [columnColorMaps]);

  // Chart selection logic
  useEffect(() => {
    const byGenotypeID = new Map(rawData.map((p) => [p.genotypeID, p]));
    const plotSelectedData =
      chartSelection.IID.length > 0
        ? chartSelection.IID.map((id) => byGenotypeID.get(id)).filter(Boolean) as PCAPassportData[]
        : rawData;
    setTableData(plotSelectedData);
  }, [chartSelection, rawData]);

  const hasActiveFilter = activeFilterFields.length > 0;
  useFilterGroupBy(hasActiveFilter, groupBy, setGroupBy);

  // Used to create the subset for pca-plot
  useEffect(() => {
    setTableFiltered({ IID: filteredData.map((p) => p.genotypeID), hasActiveFilter })
  }, [filteredData, hasActiveFilter, setTableFiltered])

  const table = useReactTable({
    columns,
    data: filteredData,
    pageCount: Math.ceil((filteredData?.length || 0) / pagination.pageSize),
    getRowId: (row: PCAPassportData) => row.genotypeID,
    state: {
      pagination,
      sorting,
      columnOrder,
      columnSizing,
    },
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    meta: {
      groupBy,
      activeFilterFields,
      columnColorMaps,
    },
  });

  return (
    <div className="w-full self-start">
      <PcaTableToolbar
        table={table}
        filters={filters}
        fields={fieldsWithCustomList}
        onFiltersChange={handleFiltersChange}
        onClearFilters={clearFilters}
        groupBy={groupBy}
        setGroupBy={setGroupBy}
        chartSelection={chartSelection}
        onClearSelection={onClearSelection}
        shownCount={filteredData.length}
        totalCount={isLoading ? 0 : rawData.length}
      />
      <DataGrid
        table={table}
        recordCount={filteredData?.length || 0}
        isLoading={isLoading}
        loadingMode="spinner"
        loadingMessage="Loading passport data..."
        tableLayout={{
          columnsMovable: true,
          headerSticky: true,
          columnsVisibility: true,
          columnsPinnable: true
        }}
      >
        <div className="space-y-2.5">
          <DataGridContainer>
            <ScrollArea className="h-[80vh]">
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </DataGridContainer>
          <DataGridPagination />
        </div>
      </DataGrid>
    </div>
  );
}
