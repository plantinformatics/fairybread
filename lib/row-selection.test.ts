import { expect, test } from "bun:test"
import { toggleRows } from "@/lib/row-selection"

const ids = ["a", "b", "c", "d"]

test("toggleRows flips a single row without changing the original set", () => {
  const selected = new Set(["a"])
  expect(toggleRows(selected, ids, "b")).toEqual(new Set(["a", "b"]))
  expect(toggleRows(selected, ids, "a")).toEqual(new Set())
  expect(selected).toEqual(new Set(["a"]))
})

test("toggleRows fills the range in either direction", () => {
  expect(toggleRows(new Set(["a"]), ids, "c", "a")).toEqual(new Set(["a", "b", "c"]))
  expect(toggleRows(new Set(["d"]), ids, "b", "d")).toEqual(new Set(["b", "c", "d"]))
})

test("toggleRows clears the range when the clicked row was selected", () => {
  expect(toggleRows(new Set(ids), ids, "c", "b")).toEqual(new Set(["a", "d"]))
})

test("toggleRows ignores an anchor that is no longer listed", () => {
  expect(toggleRows(new Set(), ids, "c", "removed")).toEqual(new Set(["c"]))
})
