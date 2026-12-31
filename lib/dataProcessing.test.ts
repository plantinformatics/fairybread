import { describe, expect, test } from "bun:test"
import {
  buildGroupedEntries,
  buildRowColorMap,
  createPlotData,
  createPreviewPlotData,
  joinListFields,
  replaceNullsWithMissing,
  separateUnmatched,
  type GroupedEntry,
} from "@/lib/dataProcessing"
import type { PCAPassportData } from "@/config/table-and-filter-config"

// Partial fixture: only the fields grouping and plotting read. `country` is a
// stand-in group-by column, and numeric PCs check values pass through untouched.
const row = (genotypeID: string, country: string) =>
  ({
    genotypeID,
    country,
    accessionName: `acc-${genotypeID}`,
    pca: { IID: genotypeID, PC1: 1, PC2: 2, PC3: 3 },
  }) as unknown as PCAPassportData

describe("replaceNullsWithMissing", () => {
  test("replaces nulls at any depth and keeps other values", () => {
    expect(replaceNullsWithMissing({ a: null, b: { c: [null, 0, ""] } })).toEqual({
      a: "N/A",
      b: { c: ["N/A", 0, ""] },
    })
  })

  test("handles top-level null, primitives and arrays", () => {
    expect(replaceNullsWithMissing(null)).toBe("N/A")
    expect(replaceNullsWithMissing(undefined)).toBeUndefined()
    expect(replaceNullsWithMissing(5)).toBe(5)
    expect(replaceNullsWithMissing("x")).toBe("x")
    expect(replaceNullsWithMissing([null, [null, { a: null }]])).toEqual(["N/A", ["N/A", { a: "N/A" }]])
  })
})

describe("joinListFields", () => {
  test("joins arrays into a sorted string, empty arrays become null, other values untouched", () => {
    expect(
      joinListFields({ "subsets.title": ["CAIGE Disease Core Set Barley", "CAIGE Barley"], empty: [], none: null, name: "x" }),
    ).toEqual({ "subsets.title": "CAIGE Barley; CAIGE Disease Core Set Barley", empty: null, none: null, name: "x" })
  })
})

describe("buildGroupedEntries", () => {
  const data = [
    row("1", "AUS"),
    row("2", "AUS"),
    row("3", "AUS"),
    row("4", "IND"),
    row("5", "IND"),
    row("6", "TUR"),
    row("7", "N/A"),
  ]

  test("keeps the largest groups in size order, then Other and N/A", () => {
    const groups = buildGroupedEntries(data, "country", [], 2)
    expect(groups.map(([key, items]) => [key, items.length])).toEqual([
      ["AUS", 3],
      ["IND", 2],
      ["Other", 1],
      ["N/A", 1],
    ])
  })

  test("textFilter groups rows by whether they were matched", () => {
    const groups = Object.fromEntries(buildGroupedEntries(data, "textFilter", ["1", "6"]))
    expect(groups.Match.map((r) => r.genotypeID)).toEqual(["1", "6"])
    expect(groups["Not Match"]).toHaveLength(5)
  })
})

describe("buildRowColorMap", () => {
  test("assigns one palette colour per group", () => {
    const colors = buildRowColorMap(
      [
        ["AUS", [row("1", "AUS"), row("2", "AUS")]],
        ["IND", [row("3", "IND")]],
      ],
      "Vibrant",
    )
    expect(colors.get("1")).toBe(colors.get("2"))
    expect(colors.get("1")).not.toBe(colors.get("3"))
  })

  test("returns an empty map for an unknown palette", () => {
    expect(buildRowColorMap([["AUS", [row("1", "AUS")]]], "nope").size).toBe(0)
  })
})

describe("createPlotData", () => {
  const groups: GroupedEntry[] = [["AUS", [row("1", "AUS")]]]
  const options = {
    groupBy: "country",
    groupByLabel: "Country of Origin",
    pcAxes: { x: "PC1", y: "PC2", z: null } as const,
    palette: "Vibrant",
  }

  test("builds a 2D scattergl trace when no z axis is set", () => {
    const [trace] = createPlotData(groups, options)
    expect(trace).toMatchObject({ type: "scattergl", x: [1], y: [2], text: ["1"] })
    expect(trace).not.toHaveProperty("z")
  })

  test("builds a scatter3d trace when a z axis is set", () => {
    const [trace] = createPlotData(groups, { ...options, pcAxes: { x: "PC1", y: "PC2", z: "PC3" } })
    expect(trace).toMatchObject({ type: "scatter3d", z: [3] })
  })

  test("matches are drawn on top in the same colour, whichever row comes first", () => {
    const data = [row("1", "AUS"), row("2", "IND")]
    const plot = (matched: string[]) =>
      createPlotData(buildGroupedEntries(data, "textFilter", matched), { ...options, groupBy: "textFilter" })
    const firstMatched = plot(["1"])
    const lastMatched = plot(["2"])
    for (const traces of [firstMatched, lastMatched]) {
      expect(traces.map((trace) => trace.name)).toEqual(["Not Match (1)", "Match (1)"])
    }
    expect(firstMatched.map((trace) => trace.marker?.color)).toEqual(lastMatched.map((trace) => trace.marker?.color))
  })

  test("trace uids are safe in CSS selectors and differ between groups", () => {
    const uids = createPlotData([["Côte d'Ivoire", [row("1", "x")]], ["N/A", [row("2", "x")]]], options).map((t) => t.uid)
    expect(uids.every((uid) => /^\w+$/.test(uid ?? ""))).toBe(true)
    expect(new Set(uids).size).toBe(2)
  })

  test("hover text uses the readable group-by name", () => {
    const [trace] = createPlotData(groups, options)
    expect(trace.hovertemplate).toContain("<b>Country of Origin:</b>")
  })
})

describe("separateUnmatched", () => {
  test("filtering keeps each group's colour and moves other rows to Not Match", () => {
    const options = {
      groupBy: "country",
      groupByLabel: "Country",
      pcAxes: { x: "PC1", y: "PC2", z: null } as const,
      palette: "Vibrant",
    }
    const groups = buildGroupedEntries([row("1", "AUS"), row("2", "AUS"), row("3", "IND")], "country")
    const colorOf = (traces: ReturnType<typeof createPlotData>, name: string) =>
      traces.find((trace) => trace.name === name)?.marker?.color
    const all = createPlotData(groups, options)
    const filtered = createPlotData(separateUnmatched(groups, ["3"]), options)
    expect(filtered.map((trace) => trace.name)).toEqual(["Not Match (2)", "IND (1)"])
    expect(colorOf(filtered, "IND (1)")).toBe(colorOf(all, "IND (1)"))
  })
})

describe("createPreviewPlotData", () => {
  const rows = [{ IID: "a", PC1: "1", PC2: "2", PC3: "3" }, { IID: "b", PC1: "4", PC2: "5", PC3: "6" }] as PCAPassportData["pca"][]

  test("draws every row in one trace on the chosen axes", () => {
    const traces = createPreviewPlotData(rows, { x: "PC2", y: "PC1", z: null })
    expect(traces).toHaveLength(1)
    expect(traces[0]).toMatchObject({ x: ["2", "5"], y: ["1", "4"], text: ["a", "b"], type: "scattergl" })
  })

  test("uses a 3D trace when a Z axis is set", () => {
    const [trace] = createPreviewPlotData(rows, { x: "PC1", y: "PC2", z: "PC3" })
    expect(trace).toMatchObject({ z: ["3", "6"], type: "scatter3d" })
  })
})
