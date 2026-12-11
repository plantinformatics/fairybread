import { expect, test } from "bun:test"
import { MAX_REPORT_LENGTH, buildClientErrorReport, parseClientErrorReport } from "@/lib/client-errors"

test("buildClientErrorReport describes the error and survives a round trip", () => {
  const report = buildClientErrorReport(new TypeError("x is undefined"), "uncaught", "/data-explorer?file=Wheat")
  expect(report).toMatchObject({ source: "uncaught", message: "TypeError: x is undefined", page: "/data-explorer?file=Wheat" })
  expect(parseClientErrorReport(JSON.stringify(report))).toEqual(report)
})

test("buildClientErrorReport accepts thrown values that aren't errors", () => {
  expect(buildClientErrorReport("boom", "uncaught", "/")).toMatchObject({ message: "boom", stack: "" })
})

test("buildClientErrorReport ignores browser noise and browser extensions", () => {
  expect(buildClientErrorReport("ResizeObserver loop completed with undelivered notifications.", "uncaught", "/")).toBeNull()
  expect(buildClientErrorReport("Script error.", "uncaught", "/")).toBeNull()
  const extensionError = new Error("boom")
  extensionError.stack = "Error: boom\n at chrome-extension://abc/content.js:1:1"
  expect(buildClientErrorReport(extensionError, "uncaught", "/")).toBeNull()
})

test("buildClientErrorReport keeps long reports within the request limit", () => {
  const error = new Error("m".repeat(50_000))
  error.stack = "s".repeat(50_000)
  const report = buildClientErrorReport(error, "uncaught", "/?customList=" + "a".repeat(50_000))
  expect(JSON.stringify(report).length).toBeLessThan(MAX_REPORT_LENGTH)
})

test("parseClientErrorReport rejects anything that isn't a report", () => {
  expect(parseClientErrorReport("not json")).toBeNull()
  expect(parseClientErrorReport("null")).toBeNull()
  expect(parseClientErrorReport('{"source":"uncaught","message":1,"stack":"","page":"/"}')).toBeNull()
})
