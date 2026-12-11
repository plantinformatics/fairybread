import { expect, test } from "bun:test"
import type { Filter } from "@/components/reui/filters"
import { datasetName, exportScope, listMatch, loadDurationBucket, newlyAppliedFilters } from "@/lib/analytics"

const filter = (field: string, values: string[], operator = "contains"): Filter => ({ id: field, field, operator, values })

test("datasetName names the dataset and groups unknown URL values", () => {
  expect(datasetName("Barley", "AGG accessions only")).toBe("Barley - AGG accessions only")
  expect(datasetName("Barley", "made up")).toBe("Barley - All Accessions")
  expect(datasetName("made up", "All Accessions")).toBe("Unknown")
})

test("loadDurationBucket splits at 3 and 10 seconds", () => {
  expect([0, 2_999, 3_000, 9_999, 10_000].map(loadDurationBucket)).toEqual(["under 3s", "under 3s", "3-10s", "3-10s", "over 10s"])
})

test("exportScope ignores filters that have no value yet", () => {
  expect(exportScope([], false)).toBe("all")
  expect(exportScope([filter("region", [""])], false)).toBe("all")
  expect(exportScope([filter("region", ["Asia"])], false)).toBe("filtered")
  expect(exportScope([], true)).toBe("plot selection")
  expect(exportScope([filter("region", ["Asia"])], true)).toBe("filtered plot selection")
})

test("listMatch reports how much of the list matched", () => {
  expect(listMatch(2, 0)).toBe("all")
  expect(listMatch(1, 1)).toBe("some")
  expect(listMatch(0, 2)).toBe("none")
  expect(listMatch(0, 0)).toBe("none")
})

test("newlyAppliedFilters returns only new or changed filters that have a value", () => {
  const region = filter("region", ["Asia"])
  expect(newlyAppliedFilters([region], [region, filter("donorName", [""])])).toEqual([])
  expect(newlyAppliedFilters([region], [])).toEqual([])
  const changed = filter("region", ["Europe"])
  expect(newlyAppliedFilters([region], [changed])).toEqual([changed])
  const empty = filter("region", [], "empty")
  expect(newlyAppliedFilters([region], [region, empty])).toEqual([empty])
})
