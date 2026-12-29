import { describe, expect, test } from "bun:test"
import type { Filter, FilterFieldConfig } from "@/components/reui/filters"
import { filtersFromQueryStates, sameQueryStates, toQueryStates } from "@/lib/filter-url"

const fieldsMap: Record<string, FilterFieldConfig> = {
  region: { key: "region", type: "text", defaultOperator: "contains" },
  "countryOfOrigin.name": { key: "countryOfOrigin.name", type: "text", defaultOperator: "contains" },
}
const filter = (field: string, operator: string, values: string[]): Filter => ({
  id: `url:${field}`,
  field,
  operator,
  values,
})

describe("filter URL state", () => {
  test("a non-default operator survives a round trip", () => {
    const filters = [
      filter("region", "contains", ["Asia"]),
      filter("countryOfOrigin.name", "not_contains", ["India"]),
    ]
    const states = toQueryStates(filters, fieldsMap)
    expect(states.filterOps).toEqual(["countryOfOrigin.name:not_contains"])
    expect(filtersFromQueryStates(states, fieldsMap)).toEqual(filters)
  })

  test("operators without a value survive a round trip", () => {
    const filters = [filter("region", "not_empty", [])]
    expect(filtersFromQueryStates(toQueryStates(filters, fieldsMap), fieldsMap)).toEqual(filters)
  })

  test("links without operators use the field default", () => {
    expect(filtersFromQueryStates({ region: ["Asia"] }, fieldsMap)).toEqual([
      filter("region", "contains", ["Asia"]),
    ])
  })

  test("a filter still waiting for a value isn't written", () => {
    const states = toQueryStates([filter("region", "not_contains", [""])], fieldsMap)
    expect(sameQueryStates(states, {})).toBe(true)
  })
})
