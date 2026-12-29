/** Space between a column's widest content and the next column, in px. Includes the cells' 32px of padding. */
export const COLUMN_GAP = 36

/** Extra width while a column shows colour dots, in px: the 10px dot and the 8px after it. */
export const COLOR_DOT_SPACE = 18

/**
 * Widest content of each column by column `id`, in px, across every crop. That is the bold header with
 * its sort icon, or the longest piece of text that shouldn't be split when a value wraps onto two lines.
 */
export const COLUMN_CONTENT_WIDTHS: Record<string, number> = {
    "Genotype ID": 146,
    "Accession Number": 149,
    "Accession Name": 134,
    "Country of Origin": 137,
    "Region": 66,
    "Sub-Region": 100,
    "DOI": 129,
    "Taxonomy": 114,
    "Donor Name": 148,
    "Biological status": 134,
    "Subsets": 164,
}
