import type { Filter, FilterFieldConfig } from "@/components/reui/filters"
import { FILTER_OPERATORS_KEY } from "@/config/search-params"
import { hasFilterInput } from "@/lib/filter-engine"

/** Raw URL state: `field -> values`, plus `field:operator` pairs under `FILTER_OPERATORS_KEY`. */
export type FilterQueryStates = Record<string, string[] | null>
type FieldsMap = Record<string, FilterFieldConfig>

const defaultOperatorFor = (field: FilterFieldConfig | undefined): string =>
  field?.defaultOperator || (field?.type === "multiselect" ? "is_any_of" : "is")

const isValueless = (operator: string | undefined) =>
  operator === "empty" || operator === "not_empty"

/**
 * Rebuilds the `Filter[]` shape the UI expects from the URL. IDs are derived from the field key
 * rather than `createFilter`'s time/random id, so the same URL always produces the same id on both
 * the server render pass and the client hydration pass.
 */
export function filtersFromQueryStates(
  queryStates: FilterQueryStates,
  fieldsMap: FieldsMap
): Filter[] {
  const operators = new Map(
    (queryStates[FILTER_OPERATORS_KEY] ?? []).map((pair) => {
      const separator = pair.lastIndexOf(":")
      return [pair.slice(0, separator), pair.slice(separator + 1)] as const
    })
  )

  return Object.keys(fieldsMap)
    .filter((field) => queryStates[field]?.length || isValueless(operators.get(field)))
    .map((field) => ({
      id: `url:${field}`,
      field,
      operator: operators.get(field) || defaultOperatorFor(fieldsMap[field]),
      values: queryStates[field] ?? [],
    }))
}

/** The URL state for `filters`. Fields without a filter are null, which removes them from the URL. */
export function toQueryStates(filters: Filter[], fieldsMap: FieldsMap): FilterQueryStates {
  const next: FilterQueryStates = Object.fromEntries(
    Object.keys(fieldsMap).map((key) => [key, null])
  )
  const operators = new Map<string, string>()

  filters.forEach((filter) => {
    const { field, operator, values } = filter
    const cleanValues = (values || [])
      .map((value) => String(value))
      .filter((value) => value.trim() !== "")
    next[field] = cleanValues.length > 0 ? cleanValues : null

    if (hasFilterInput(filter) && operator !== defaultOperatorFor(fieldsMap[field])) {
      operators.set(field, operator)
    } else {
      operators.delete(field)
    }
  })

  next[FILTER_OPERATORS_KEY] =
    operators.size > 0 ? [...operators].map(([field, operator]) => `${field}:${operator}`) : null
  return next
}

/** Compares two query-state maps, treating `[]` and `null` as equal. */
export const sameQueryStates = (a: FilterQueryStates, b: FilterQueryStates): boolean =>
  Object.keys({ ...a, ...b }).every((key) => {
    const left = a[key] ?? []
    const right = b[key] ?? []
    return left.length === right.length && left.every((value, i) => value === right[i])
  })
