import { useEffect, useRef } from "react"

import type { Filter } from "@/components/reui/filters"
import { newlyAppliedFilters, trackEvent } from "@/lib/analytics"

/** Long enough that a value being typed counts once, when the user stops. */
const SETTLE_MS = 2000

/**
 * Tracks each filter once the user has finished setting it. Filters already in the URL on arrival
 * aren't tracked. `isReady` is false while there is no data to filter.
 */
export function useFilterAnalytics(filters: Filter[], matchCount: number, isReady: boolean) {
  const trackedFiltersRef = useRef(filters)

  useEffect(() => {
    if (!isReady) return

    const timer = setTimeout(() => {
      for (const { field } of newlyAppliedFilters(trackedFiltersRef.current, filters)) {
        trackEvent("filter_applied", { field, result: matchCount > 0 ? "matches" : "no matches" })
      }
      trackedFiltersRef.current = filters
    }, SETTLE_MS)

    return () => clearTimeout(timer)
  }, [filters, matchCount, isReady])
}
