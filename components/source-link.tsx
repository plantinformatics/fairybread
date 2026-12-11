'use client';

import type { ComponentProps, MouseEvent } from 'react';
import { usePcaData } from '@/context/pca-data-context';
import { trackEvent, type SourceDestination } from '@/lib/analytics';

/** A link that opens an accession or source dataset in a new tab, and tracks that it was opened. */
export function SourceLink({
  destination,
  onClick,
  onAuxClick,
  ...props
}: ComponentProps<'a'> & { destination: SourceDestination }) {
  const { dataset } = usePcaData();
  const trackOpened = () => trackEvent('source_opened', { dataset, destination });

  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      {...props}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        trackOpened();
        onClick?.(event);
      }}
      onAuxClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (event.button === 1) trackOpened(); // middle click
        onAuxClick?.(event);
      }}
    />
  );
}
