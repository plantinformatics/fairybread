'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import { createLocalStorageStore, parseStoredBoolean, useLocalStorageStore } from '@/lib/local-storage-store';

// `true` on the server, so the tour never flashes up for people who have seen it.
const tourSeenStore = createLocalStorageStore(
  'pca-tour-seen',
  (raw) => parseStoredBoolean(raw, false),
  String,
  true,
);

interface TourContextValue {
  /** Whether the tour should show: on the first visit, or after `startTour`. */
  isTourActive: boolean;
  startTour: () => void;
  /** Close the tour and don't show it on later visits. */
  endTour: () => void;
}

const TourContext = createContext<TourContextValue | undefined>(undefined);

export function TourProvider({ children }: { children: React.ReactNode }) {
  const hasSeenTour = useLocalStorageStore(tourSeenStore);
  // What the user last asked for in this tab. Also lets the tour close when storage is blocked.
  const [requested, setRequested] = useState<boolean | null>(null);

  const startTour = useCallback(() => setRequested(true), []);
  const endTour = useCallback(() => {
    setRequested(false);
    tourSeenStore.set(true);
  }, []);

  return (
    <TourContext.Provider value={{ isTourActive: requested ?? !hasSeenTour, startTour, endTour }}>
      {children}
    </TourContext.Provider>
  );
}

export function useTour(): TourContextValue {
  const ctx = useContext(TourContext);
  if (ctx === undefined) {
    throw new Error('useTour must be used within a <TourProvider>');
  }
  return ctx;
}
