'use client';

import Link from 'next/link';
import { useQueryState } from 'nuqs';
import { ChartScatter } from 'lucide-react';

import { CustomListTable } from '@/components/custom-list/custom-list-table';
import { GenotypeInput } from '@/components/custom-list/genotype-input';
import { Button } from '@/components/ui/button';
import { APPLY_CUSTOM_LIST_KEY, searchParams, serializeSearchParams } from '@/config/search-params';
import { useCustomList } from '@/context/custom-list-context';
import { usePcaData } from '@/context/pca-data-context';

export default function CustomListPage() {
  // The crop is picked in the top bar. Each crop has its own list.
  const { file, subset } = usePcaData();
  const { customList } = useCustomList();
  const [groupBy] = useQueryState('groupBy', searchParams.groupBy);

  return (
    <div className="mr-auto w-full max-w-7xl px-6 py-8">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Custom Genotype List</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Collect the genotypes you care about, then pick them out on the plot. Each crop keeps its own list.
          </p>
        </div>
        {customList.length > 0 && (
          <Button
            nativeButton={false}
            render={
              <Link
                href={serializeSearchParams('/data-explorer', {
                  file,
                  subset,
                  groupBy,
                  [APPLY_CUSTOM_LIST_KEY]: true,
                })}
              />
            }
          >
            <ChartScatter data-icon="inline-start" />
            View on plot
          </Button>
        )}
      </div>

      {/* Keyed by crop, so search, selection and file errors don't carry over to another crop's list. */}
      <div key={file} className="mt-6 grid grid-cols-[20rem_minmax(0,1fr)] items-start gap-6">
        <GenotypeInput />
        <div className="h-[calc(100vh-13rem)] min-h-96">
          <CustomListTable />
        </div>
      </div>
    </div>
  );
}
