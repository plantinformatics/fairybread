'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, ListPlus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { copyIds } from '@/components/custom-list/copy-ids';
import { SourceLink } from '@/components/source-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Skeleton } from '@/components/ui/skeleton';
import type { PCAPassportData } from '@/config/table-and-filter-config';
import { useCustomList } from '@/context/custom-list-context';
import { usePcaData } from '@/context/pca-data-context';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 50;

/** A listed genotype ID and its passport row, which is missing if the loaded subset doesn't include it. */
type ListEntry = { id: string; row?: PCAPassportData };

const matchesSearch = ({ id, row }: ListEntry, search: string) =>
  [id, row?.accessionName, row?.accessionNumber, row?.['countryOfOrigin.name']].some((value) =>
    value?.toLowerCase().includes(search),
  );

/**
 * The saved list with its passport data. Searchable, with rows that can be removed or copied in bulk.
 * The selection bar and shift-click ranges are adapted from React Bits Pro's `list-5` and `data-table-2`.
 */
export function CustomListTable() {
  const { file, dataset, rawData, isLoading } = usePcaData();
  const { customList, setCustomList, isHydrated } = useCustomList();
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const lastToggledRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const entries = useMemo<ListEntry[]>(() => {
    const rowsById = new Map(rawData.map((row) => [row.genotypeID, row]));
    return customList.map((id) => ({ id, row: rowsById.get(id) }));
  }, [customList, rawData]);

  const search = searchText.trim().toLowerCase();
  const visible = useMemo(
    () => (search ? entries.filter((entry) => matchesSearch(entry, search)) : entries),
    [entries, search],
  );
  const missingCount = isLoading || rawData.length === 0 ? 0 : entries.filter((entry) => !entry.row).length;

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageStart = currentPage * PAGE_SIZE;
  const pageEntries = visible.slice(pageStart, pageStart + PAGE_SIZE);

  // Only rows the search still shows count as selected, so a bulk action never touches hidden rows.
  const selectedIds = visible.filter(({ id }) => selected.has(id)).map(({ id }) => id);
  const isAllSelected = visible.length > 0 && selectedIds.length === visible.length;

  const goToPage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  /** Shift-click gives every row between the last toggled one and this one the same state. */
  const toggle = (id: string, isRange: boolean) => {
    const ids = visible.map((entry) => entry.id);
    const to = ids.indexOf(id);
    const anchor = isRange && lastToggledRef.current !== null ? ids.indexOf(lastToggledRef.current) : -1;
    const from = anchor === -1 ? to : anchor;
    const next = new Set(selected);
    const isSelecting = !selected.has(id);
    for (const rangeId of ids.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      if (isSelecting) next.add(rangeId);
      else next.delete(rangeId);
    }
    setSelected(next);
    lastToggledRef.current = id;
  };

  const remove = (ids: string[]) => {
    const removed = new Set(ids);
    const previous = customList;
    setCustomList(customList.filter((id) => !removed.has(id)));
    setSelected(new Set([...selected].filter((id) => !removed.has(id))));
    toast(ids.length === 1 ? `Removed ${ids[0]}` : `Removed ${ids.length.toLocaleString()} genotypes`, {
      action: { label: 'Undo', onClick: () => setCustomList(previous) },
    });
  };

  if (!isHydrated) return <Skeleton className="h-full rounded-xl" />;

  if (customList.length === 0) {
    return (
      <section className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed px-6 text-center">
        <ListPlus className="size-6 text-muted-foreground" />
        <h2 className="mt-3 text-sm font-semibold">No {file} genotypes yet</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Add some and they&apos;ll appear here with their passport data, ready to view on the plot.
        </p>
      </section>
    );
  }

  return (
    <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      <header className="flex h-12 shrink-0 items-center gap-1 border-b bg-muted/30 pr-2 pl-4">
        {selectedIds.length > 0 ? (
          <>
            <span className="mr-auto text-sm font-semibold tabular-nums" aria-live="polite">
              {selectedIds.length.toLocaleString()} selected
            </span>
            <Button size="sm" variant="ghost" onClick={() => copyIds(selectedIds)}>
              <Copy data-icon="inline-start" />
              Copy IDs
            </Button>
            <Button size="sm" variant="destructive" onClick={() => remove(selectedIds)}>
              <Trash2 data-icon="inline-start" />
              Remove
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Clear selection" onClick={() => setSelected(new Set())}>
              <X />
            </Button>
          </>
        ) : (
          <>
            <h2 className="text-sm font-semibold tracking-tight whitespace-nowrap">{file} list</h2>
            <span className="mr-auto ml-2 text-sm text-muted-foreground tabular-nums">
              {customList.length.toLocaleString()}
            </span>
            <InputGroup className="mr-1 h-8 w-56 min-w-0 shrink">
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Search your list"
                placeholder="Search your list"
                value={searchText}
                onChange={(event) => {
                  setSearchText(event.target.value);
                  setPage(0);
                }}
              />
            </InputGroup>
            <Button size="sm" variant="ghost" onClick={() => copyIds(customList)}>
              <Copy data-icon="inline-start" />
              Copy all
            </Button>
            <Button size="sm" variant="ghost" onClick={() => remove(customList)}>
              <Trash2 data-icon="inline-start" />
              Clear
            </Button>
          </>
        )}
      </header>

      {missingCount > 0 && (
        <p className="shrink-0 border-b px-4 py-2 text-xs text-muted-foreground">
          {missingCount.toLocaleString()} of these {missingCount === 1 ? "isn't" : "aren't"} in {dataset}, so{' '}
          {missingCount === 1 ? "it won't" : "they won't"} show on the plot.
        </p>
      )}

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-card text-left text-xs text-muted-foreground shadow-[inset_0_-1px_0_var(--border)]">
            <tr className="[&>th]:h-9 [&>th]:pr-4 [&>th]:font-medium [&>th]:whitespace-nowrap">
              <th className="w-10 pl-4">
                <Checkbox
                  aria-label="Select all"
                  checked={isAllSelected}
                  indeterminate={selectedIds.length > 0 && !isAllSelected}
                  onCheckedChange={() => setSelected(new Set(isAllSelected ? [] : visible.map(({ id }) => id)))}
                  // The shared checkbox only has a tick, so draw the partly selected dash here.
                  className="data-indeterminate:border-primary data-indeterminate:bg-primary dark:data-indeterminate:bg-primary data-indeterminate:text-primary-foreground data-indeterminate:before:absolute data-indeterminate:before:h-0.5 data-indeterminate:before:w-2 data-indeterminate:before:bg-current data-indeterminate:[&_svg]:hidden"
                />
              </th>
              <th>Genotype ID</th>
              <th>Accession Name</th>
              <th>Accession Number</th>
              <th>Country</th>
              <th className="w-10">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pageEntries.map(({ id, row }) => (
              <tr
                key={id}
                className={cn(
                  'group/row border-b last:border-0 hover:bg-muted/40 [&>td]:h-10 [&>td]:pr-4',
                  selected.has(id) && 'bg-primary/5 hover:bg-primary/10',
                )}
              >
                <td className="pl-4">
                  <Checkbox
                    aria-label={`Select ${id}`}
                    checked={selected.has(id)}
                    onCheckedChange={(_, { event }) => toggle(id, 'shiftKey' in event && Boolean(event.shiftKey))}
                  />
                </td>
                <td className="font-mono text-xs whitespace-nowrap">{id}</td>
                {row ? (
                  <>
                    <td className="max-w-56 truncate" title={row.accessionName}>{row.accessionName || '—'}</td>
                    <td className="whitespace-nowrap">
                      {/* Genesys uses the DOI as the record URL, not the accession number */}
                      {row.doi ? (
                        <SourceLink
                          destination="Genesys"
                          href={`https://www.genesys-pgr.org/${row.doi}`}
                          className="underline decoration-border underline-offset-4 hover:decoration-current"
                        >
                          {row.accessionNumber || row.doi}
                        </SourceLink>
                      ) : (
                        row.accessionNumber || '—'
                      )}
                    </td>
                    <td className="max-w-40 truncate">{row['countryOfOrigin.name'] || '—'}</td>
                  </>
                ) : (
                  <td colSpan={3} className="text-muted-foreground">
                    {isLoading ? <Skeleton className="h-4 w-3/4" /> : 'No data in this dataset'}
                  </td>
                )}
                <td>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${id}`}
                    className="text-muted-foreground opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
                    onClick={() => remove([id])}
                  >
                    <X />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Nothing in your list matches &ldquo;{searchText.trim()}&rdquo;.
          </p>
        )}
      </div>

      {pageCount > 1 && (
        <footer className="flex h-11 shrink-0 items-center justify-end gap-1 border-t bg-muted/30 pr-2 pl-4">
          <span className="mr-auto text-xs text-muted-foreground tabular-nums">
            {(pageStart + 1).toLocaleString()}–{(pageStart + pageEntries.length).toLocaleString()} of{' '}
            {visible.length.toLocaleString()}
          </span>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Previous page"
            disabled={currentPage === 0}
            onClick={() => goToPage(currentPage - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Next page"
            disabled={currentPage === pageCount - 1}
            onClick={() => goToPage(currentPage + 1)}
          >
            <ChevronRight />
          </Button>
        </footer>
      )}
    </section>
  );
}
