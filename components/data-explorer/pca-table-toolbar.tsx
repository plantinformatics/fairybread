'use client';

import { Button } from '@/components/ui/button';
import { DataGridColumnVisibility } from '@/components/reui/data-grid/data-grid-column-visibility';
import { Filters, type Filter, type FilterFieldConfig } from '@/components/reui/filters';
import { FunnelX, Plus, Settings2, X } from 'lucide-react';
import type { Table } from '@tanstack/react-table';

import { PcaGroupByDropdown } from '@/components/data-explorer/pca-group-by-dropdown';
import { PcaExportDialog } from '@/components/data-explorer/pca-export-dialog';

import { type PCAPassportData } from '@/config/table-and-filter-config';

export function PcaTableToolbar({
  table,
  filters,
  fields,
  onFiltersChange,
  onClearFilters,
  groupBy,
  setGroupBy,
  chartSelection,
  onClearSelection,
  shownCount,
  totalCount,
}: {
  table: Table<PCAPassportData>;
  filters: Filter[];
  fields: FilterFieldConfig[];
  onFiltersChange: (newFilters: Filter[]) => void;
  onClearFilters: () => void;
  groupBy: string;
  setGroupBy: (value: string) => void | Promise<unknown>;
  chartSelection: { IID: string[] };
  onClearSelection: () => void;
  /** Genotypes left after the plot selection and filters. */
  shownCount: number;
  /** Genotypes in the dataset, or 0 while it loads. */
  totalCount: number;
}) {
  const selectedCount = chartSelection.IID.length;

  return (
    <div className="mb-5 flex flex-wrap items-start gap-2.5">
      <div className="flex-1">
        <Filters
          filters={filters}
          fields={fields}
          onChange={onFiltersChange}
          showSearchInput={true}
          size="sm"
          trigger={
            <Button variant="outline" size="sm" data-tour="filter">
              <Plus className="mr-1 h-4 w-4" />
              Add Filter
            </Button>
          }
        />
      </div>
      {/* Drops to its own line when a filter leaves too little room beside it. */}
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2.5">
        {selectedCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            className="tabular-nums"
            onClick={onClearSelection}
            aria-label={`Clear plot selection of ${selectedCount} points`}
          >
            {selectedCount.toLocaleString('en-AU')} {selectedCount === 1 ? 'point' : 'points'} selected
            <X className="ml-1 h-4 w-4" />
          </Button>
        )}
        {totalCount > 0 && (
          <p className="shrink-0 text-sm text-muted-foreground tabular-nums" aria-live="polite">
            <span className="font-medium text-foreground">{shownCount.toLocaleString('en-AU')}</span>
            {' '}of {totalCount.toLocaleString('en-AU')} genotypes
          </p>
        )}
        <PcaExportDialog
          table={table}
          filters={filters}
          fields={fields}
          chartSelection={chartSelection}
        />
        <DataGridColumnVisibility
          table={table}
          trigger={
            <Button variant="outline" size="sm" data-tour="table-tools">
              <Settings2 className="mr-1 h-4 w-4" />
              Columns
            </Button>
          }
        />
        <PcaGroupByDropdown
          groupBy={groupBy}
          setGroupBy={setGroupBy}
        />
        {filters.length > 0 && (
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            <FunnelX /> Clear
          </Button>
        )}
      </div>
    </div>
  );
}
