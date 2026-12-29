import { expect, test } from "bun:test"
import { projectSamplePoints } from "@/lib/plot-preview"

const width = (values: number[]) => Math.max(...values.map(Math.abs))

test("each axis fills the preview by default", () => {
  const points = projectSamplePoints({ x: "PC1", y: "PC10", z: null }, false)
  expect(width(points.map((p) => p.x))).toBeCloseTo(1)
  expect(width(points.map((p) => p.y))).toBeCloseTo(1)
})

test("equal scale keeps the smaller axis in the larger one's units", () => {
  const points = projectSamplePoints({ x: "PC1", y: "PC10", z: null }, true)
  expect(width(points.map((p) => p.x))).toBeCloseTo(1)
  expect(width(points.map((p) => p.y))).toBeLessThan(0.5)
})

test("a Z axis changes the view and stays inside the preview", () => {
  const flat = projectSamplePoints({ x: "PC1", y: "PC2", z: null }, false)
  const points = projectSamplePoints({ x: "PC1", y: "PC2", z: "PC3" }, false)
  expect(points).not.toEqual(flat)
  expect(points.every((p) => Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1)).toBe(true)
})
