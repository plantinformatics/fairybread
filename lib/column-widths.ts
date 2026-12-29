import { COLOR_DOT_SPACE, COLUMN_CONTENT_WIDTHS, COLUMN_GAP } from "@/config/column-widths"

/** Width of every table column by column `id`. Columns in `dottedColumnIds` get room for their colour dot. */
export function getColumnWidths(dottedColumnIds: string[]): Record<string, number> {
  return Object.fromEntries(
    Object.entries(COLUMN_CONTENT_WIDTHS).map(([id, contentWidth]) => [
      id,
      contentWidth + COLUMN_GAP + (dottedColumnIds.includes(id) ? COLOR_DOT_SPACE : 0),
    ]),
  )
}
