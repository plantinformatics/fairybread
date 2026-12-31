import { expect, test } from "bun:test"
import { attachPcaRows, describeLoadProgress, splitNdjsonLines, type PassportOnlyRow, type PCARow } from "@/lib/load-progress"

test("splitNdjsonLines returns complete lines and keeps the partial tail", () => {
  expect(splitNdjsonLines('{"a":1}\n{"b":2}\n{"c"')).toEqual({ lines: ['{"a":1}', '{"b":2}'], rest: '{"c"' })
  expect(splitNdjsonLines('{"a":1}\n\n')).toEqual({ lines: ['{"a":1}'], rest: '' })
  expect(splitNdjsonLines('partial')).toEqual({ lines: [], rest: 'partial' })
})

test("describeLoadProgress reports Genolink page progress", () => {
  const d = describeLoadProgress({ stage: 'passport', chunksDone: 1, totalChunks: 4, received: 3000, totalSamples: 11500 })
  expect(d.step).toBe(2)
  expect(d.title).toContain('1 of 4 batches received')
  expect(d.detail).toContain('3,000 of 11,500')
  expect(d.fraction).toBe(0.25)
})

test("describeLoadProgress clamps download fraction", () => {
  const d = describeLoadProgress({ stage: 'downloading', receivedBytes: 3 * 1024 * 1024, totalBytes: 2 * 1024 * 1024 })
  expect(d.fraction).toBe(1)
  expect(d.detail).toBe('3.0 of 2.0 MB')
})

test("attachPcaRows matches PCA rows by genotype ID and drops rows without one", () => {
  const passport = (genotypeID: string) => ({ genotypeID }) as PassportOnlyRow
  const pca = (IID: string, PC1: string) => ({ IID, PC1 }) as PCARow
  const rows = attachPcaRows([passport("b"), passport("a"), passport("missing")], [pca("a", "1"), pca("b", "2"), pca("c", "3")])
  expect(rows.map((row) => [row.genotypeID, row.pca.PC1])).toEqual([["b", "2"], ["a", "1"]])
})
