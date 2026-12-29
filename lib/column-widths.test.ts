import { expect, test } from "bun:test";
import { COLOR_DOT_SPACE, COLUMN_CONTENT_WIDTHS, COLUMN_GAP } from "@/config/column-widths";
import { columns } from "@/config/table-and-filter-config";
import { getColumnWidths } from "@/lib/column-widths";

test("every column has the same gap after its content", () => {
  const widths = getColumnWidths([]);
  for (const [id, contentWidth] of Object.entries(COLUMN_CONTENT_WIDTHS)) {
    expect(widths[id] - contentWidth).toBe(COLUMN_GAP);
  }
});

test("only columns showing colour dots get room for them", () => {
  const plain = getColumnWidths([]);
  const dotted = getColumnWidths(["Region"]);
  expect(dotted["Region"] - plain["Region"]).toBe(COLOR_DOT_SPACE);
  expect(dotted["Sub-Region"]).toBe(plain["Sub-Region"]);
});

test("every table column has a content width", () => {
  expect(Object.keys(COLUMN_CONTENT_WIDTHS).sort()).toEqual(columns.map((column) => String(column.id)).sort());
});
