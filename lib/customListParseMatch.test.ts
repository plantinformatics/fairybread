import { describe, expect, test } from "bun:test"
import type { PCAPassportData } from "@/config/table-and-filter-config"
import { indexGenotypes, isConflictingList, matchTerms, parseInput } from "@/lib/customListParseMatch"

test("isConflictingList only flags IDs missing from a non-empty stored list", () => {
  expect(isConflictingList(["a", "b"], ["b"])).toBe(false)
  expect(isConflictingList(["a", "b"], ["b", "c"])).toBe(true)
  expect(isConflictingList([], ["c"])).toBe(false)
  expect(isConflictingList(["a"], [])).toBe(false)
})

describe("parseInput", () => {
  test("handles newline, comma and tab separated input", () => {
    expect(parseInput("a\nb\n\n c ")).toEqual(["a", "b", "c"])
    expect(parseInput("a, b\nc")).toEqual(["a", "b", "c"])
    expect(parseInput("a\tb\nc")).toEqual(["a", "b", "c"])
  })

  test("drops empty fields", () => {
    expect(parseInput("a,,b,")).toEqual(["a", "b"])
    expect(parseInput("")).toEqual([])
  })

  test("reads only the ID column when the first row names one", () => {
    expect(parseInput('Accession Name,Genotype ID\n"Smith, J",G1\nFoo,G2')).toEqual(["G1", "G2"])
    expect(parseInput("accessionNumber\tgenotypeID\nAGG 1\tG1")).toEqual(["G1"])
    expect(parseInput("Accession Number,Country\nAGG 1,Syria")).toEqual(["AGG 1"])
  })

  test("skips rows that end before the ID column", () => {
    expect(parseInput("Name,Genotype ID\nFoo\nBar,G2")).toEqual(["G2"])
  })

  test("ignores a byte order mark", () => {
    expect(parseInput("\uFEFFa\nb")).toEqual(["a", "b"])
  })

  test("survives stray quotes", () => {
    expect(parseInput('a"\nb')).toEqual(["a", "b"])
    expect(parseInput('"a\nb, c')).toEqual(["a", "b", "c"])
  })
})

describe("matchTerms", () => {
  const index = indexGenotypes([
    { genotypeID: "G1", accessionNumber: "AGG 1" },
    { genotypeID: "G2", accessionNumber: "AGG 1" },
    { genotypeID: "G3" },
  ] as PCAPassportData[])
  const match = (terms: string[]) => {
    const { matched, unmatched } = matchTerms(terms, index)
    return { matched: matched.map((r) => r.genotypeID), unmatched }
  }

  test("splits terms into matched rows and unmatched terms by genotypeID", () => {
    expect(match(["G2", "missing", "G1"])).toEqual({ matched: ["G2", "G1"], unmatched: ["missing"] })
  })

  test("ignores case", () => {
    expect(match(["g1"]).matched).toEqual(["G1"])
  })

  test("counts repeated terms once, keeping the first spelling", () => {
    expect(match(["G1", "g1", "Nope", "NOPE"])).toEqual({ matched: ["G1"], unmatched: ["Nope"] })
  })

  test("matches every genotype of an accession number, without repeating any", () => {
    expect(match(["G2", "agg 1"])).toEqual({ matched: ["G2", "G1"], unmatched: [] })
  })
})
