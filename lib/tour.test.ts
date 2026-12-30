import { expect, test } from "bun:test"
import { adjacentStep, isSameRect, unionRects } from "@/lib/tour"

test("unionRects surrounds every visible rectangle", () => {
  const left = { x: 10, y: 20, width: 30, height: 10 }
  const right = { x: 50, y: 15, width: 20, height: 10 }
  const hidden = { x: 0, y: 0, width: 0, height: 0 }
  expect(unionRects([left, hidden, right])).toEqual({ x: 10, y: 15, width: 60, height: 15 })
  expect(unionRects([hidden])).toBeNull()
  expect(unionRects([])).toBeNull()
})

test("isSameRect compares by value", () => {
  const rect = { x: 1, y: 2, width: 3, height: 4 }
  expect(isSameRect(rect, { ...rect })).toBe(true)
  expect(isSameRect(rect, { ...rect, y: 5 })).toBe(false)
  expect(isSameRect(rect, null)).toBe(false)
  expect(isSameRect(null, null)).toBe(true)
})

test("adjacentStep skips steps that can't be shown and stops at the ends", () => {
  const steps = [true, false, true]
  const canShow = (step: boolean) => step
  expect(adjacentStep(steps, 0, 1, canShow)).toBe(2)
  expect(adjacentStep(steps, 2, -1, canShow)).toBe(0)
  expect(adjacentStep(steps, 2, 1, canShow)).toBeNull()
  expect(adjacentStep(steps, 0, -1, canShow)).toBeNull()
})
