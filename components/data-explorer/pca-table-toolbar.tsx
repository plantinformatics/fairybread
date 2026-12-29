'use client';

import { Button } from '@/components/ui/button';
import { DataGridColumnVisibility } from '@/components/reui/data-grid/data-grid-column-visibility';
import { Filters, type Filter, type FilterFieldConfig } from '@/components/reui/filters';
import { FunnelX, Plus, Settings2 } from 'lucide-react';
import type { Table } from '@tanstack/react-table';

import { PcaExportDialog } from '@/components/data-explorer/pca-export-dialog';

import { type PCAPassportData } from '@/config/table-and-filter-config';

export function PcaTableToolbar({
  table,
  filters,
  fields,
  onFiltersChange,
  onClearFilters,
  chartSelection,
  shownCount,
  totalCount,
}: {
  table: Table<PCAPassportData>;
  filters: Filter[];
  fields: FilterFieldConfig[];
  onFiltersChange: (newFilters: Filter[]) => void;
  onClearFilters: () => void;
  chartSelection: { IID: string[] };
  /** Genotypes left after the plot selection and filters. */
  shownCount: number;
  /** Genotypes in the dataset, or 0 while it loads. */
  totalCount: number;
}) {
  return (
    <div className="mb-5 flex items-start gap-2.5">
      <div className="flex-1">
        <Filters
          filters={filters}
          fields={fields}
          onChange={onFiltersChange}
          showSearchInput={true}
          size="sm"
          trigger={
            <Button variant="outline" size="sm">
              <Plus className="mr-1 h-4 w-4" />
              Add Filter
            </Button>
          }
        />
      </div>
      {totalCount > 0 && (
        <p className="shrink-0 self-center text-sm text-muted-foreground tabular-nums" aria-live="polite">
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
          <Button variant="outline" size="sm">
            <Settings2 className="mr-1 h-4 w-4" />
            Columns
          </Button>
        }
      />
        {filters.length > 0 && (
          <Button variant="outline" size="sm" onClick={onClearFilters}>
            <FunnelX /> Clear
          </Button>
      )}
    </div>
  );
}
