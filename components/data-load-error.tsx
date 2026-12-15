'use client';

import { CircleAlert, RotateCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { usePcaData } from '@/context/pca-data-context';

/** Shown in place of the data when the selected dataset fails to load. */
export function DataLoadError() {
  const { file, reload } = usePcaData();

  return (
    <Alert variant="destructive" className="max-w-md">
      <CircleAlert />
      <AlertTitle>Couldn&apos;t load the {file} data</AlertTitle>
      <AlertDescription className="flex flex-col items-start">
        <p>The data source may be temporarily unavailable. Try again, and if it keeps happening, come back later.</p>
        <Button variant="outline" size="sm" onClick={reload}>
          <RotateCw data-icon="inline-start" />
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );
}
