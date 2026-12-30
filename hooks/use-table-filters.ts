import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQueryStates } from "nuqs"

import type { Filter, FilterFieldConfig } from "@/components/reui/filters"
import { FILTER_OPERATORS_KEY, filterValuesParser } from "@/config/search-params"
import { applyFilters } from "@/lib/filter-engine"
import { filtersFromQueryStates, sameQueryStates, toQueryStates } from "@/lib/filter-url"

/** How long typing pauses before filters reach the rows, plot and URL. */
const FILTER_DEBOUNCE_MS = 250

interface UseTableFiltersOptions<TRow extends Record<string, unknown>> {
  tableData: TRow[]
  fields: FilterFieldConfig[]
  onFiltersChange?: (filters: Filter[]) => void
}

export function useTableFilters<TRow extends Record<string, unknown>>({
  tableData,
  fields,
  onFiltersChange,
}: UseTableFiltersOptions<TRow>) {
  const queryStateParsers = useMemo(() => {
    const keys = fields
      .map((field) => field.key)
      .filter((key): key is string => Boolean(key))
    return Object.fromEntries(
      [...keys, FILTER_OPERATORS_KEY].map((key) => [key, filterValuesParser])
    )
  }, [fields])

  const fieldsMap = useMemo(() => {
    const map: Record<string, FilterFieldConfig> = {}
    fields.forEach((field) => {
      if (field.key) map[field.key] = field
    })
    return map
  }, [fields])

  const [queryStates, setQueryStates] = useQueryStates(queryStateParsers, {
    history: "push",
  })

  // Restore any filters already present in the URL (e.g. a shared link, or a
  // refresh) on first render, instead of only reflecting them in the URL.
  const [filters, setFilters] = useState<Filter[]>(() =>
    filtersFromQueryStates(queryStates, fieldsMap)
  )

  // Debounced copy used for expensive work (filtered rows → plot / colour maps).
  // `filters` stays immediate so the controlled text inputs remain responsive.
  const [appliedFilters, setAppliedFilters] = useState<Filter[]>(filters)
  const skipNextApplyRef = useRef(false)

  useEffect(() => {
    // clearFilters applies synchronously and sets this so we don't schedule a
    // second (debounced) write of the same empty state.
    if (skipNextApplyRef.current) {
      skipNextApplyRef.current = false
      return
    }

    // Same reference ⇒ nothing to apply (initial mount, or just-applied update).
    if (filters === appliedFilters) return

    const timer = setTimeout(() => {
      setAppliedFilters(filters)
      setQueryStates(toQueryStates(filters, fieldsMap))
    }, FILTER_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [filters, appliedFilters, fieldsMap, setQueryStates])

  // Adopt URL changes made outside this hook (e.g. the custom list conflict
  // dialog, or browser back/forward). Our own debounced writes always match
  // `appliedFilters`, so they're skipped. Read via a ref so this only reacts to
  // the URL changing, not to `appliedFilters` changing ahead of it.
  const appliedFiltersRef = useRef(appliedFilters)
  useEffect(() => {
    appliedFiltersRef.current = appliedFilters
  }, [appliedFilters])

  useEffect(() => {
    const current = toQueryStates(appliedFiltersRef.current, fieldsMap)
    if (sameQueryStates(current, queryStates)) return
    const next = filtersFromQueryStates(queryStates, fieldsMap)
    setFilters(next)
    setAppliedFilters(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryStates])

  const filteredData = useMemo(() => {
    // Remap filter.field to the field's dataKey (if provided) so the engine
    // reads from the correct row attribute. This lets a field have a logical
    // identity (e.g. "customList") that's distinct from the underlying data
    // key it filters on (e.g. "genotypeID").
    const resolvedFilters = appliedFilters.map((filter) => {
      const dataKey = fieldsMap[filter.field]?.dataKey
      return dataKey ? { ...filter, field: dataKey } : filter
    })
    return applyFilters<TRow>(tableData, resolvedFilters)
  }, [tableData, appliedFilters, fieldsMap])

  const handleFiltersChange = useCallback(
    (newFilters: Filter[]) => {
      setFilters(newFilters)
      onFiltersChange?.(newFilters)
    },
    [onFiltersChange]
  )

  const clearFilters = useCallback(() => {
    // Apply immediately so clear doesn't wait for the debounce window.
    skipNextApplyRef.current = true
    setFilters([])
    setAppliedFilters([])
    onFiltersChange?.([])
    setQueryStates(toQueryStates([], fieldsMap))
  }, [onFiltersChange, fieldsMap, setQueryStates])

  return {
    filters,
    appliedFilters,
    filteredData,
    handleFiltersChange,
    clearFilters,
  }
}
