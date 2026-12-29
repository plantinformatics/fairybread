import { useEffect, useRef } from "react"

import { searchParams } from "@/config/search-params"
import { TEXT_FILTER_GROUP_BY } from "@/lib/dataProcessing"

/**
 * Switches the plot to match/no match colours when the first filter is applied, and back when the
 * last one is removed. The user can pick another group-by in between. Filters already in the URL on
 * arrival don't switch it, so a shared link keeps its group-by.
 */
export function useFilterGroupBy(
  hasActiveFilter: boolean,
  groupBy: string,
  setGroupBy: (value: string) => void | Promise<unknown>
) {
  const hadActiveFilterRef = useRef(hasActiveFilter)
  const previousGroupByRef = useRef(
    hasActiveFilter && groupBy === TEXT_FILTER_GROUP_BY ? searchParams.groupBy.defaultValue : groupBy
  )

  useEffect(() => {
    if (hasActiveFilter === hadActiveFilterRef.current) return
    hadActiveFilterRef.current = hasActiveFilter

    if (hasActiveFilter) {
      previousGroupByRef.current = groupBy
      void setGroupBy(TEXT_FILTER_GROUP_BY)
    } else if (groupBy === TEXT_FILTER_GROUP_BY) {
      void setGroupBy(previousGroupByRef.current)
    }
  }, [hasActiveFilter, groupBy, setGroupBy])
}
