'use client'

import type { PCAPassportData } from '@/config/table-and-filter-config';
import { parse } from "csv-parse/sync";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Parses pasted text as CSV, TSV, or a plain newline-separated list and
 * returns a flat array of lookup terms.
 *
 * Inputs are assumed to have NO header row. Each line may contain one term,
 * or multiple comma- or tab-separated terms; all fields across all rows are
 * returned in document order. Empty fields and surrounding whitespace are
 * stripped.
 */
export function parseInput(text: string): string[] {
    // Pick a single delimiter for the whole input: tab if any line contains
    // one, otherwise comma. Plain newline-separated lists work with either.
    const delimiter = text.includes('\t') ? '\t' : ',';

    const rows: string[][] = parse(text, {
        delimiter,
        trim: true,
        skip_empty_lines: true,
        relax_column_count: true,
    });

    return rows.flatMap((row) => row).filter((field) => field.length > 0);
}

/** Looks up terms by genotype ID, ignoring case. Repeated terms are only counted once. */
export function matchTerms(
    terms: string[],
    data: PCAPassportData[],
): { matched: PCAPassportData[]; unmatched: string[] } {
    const rowsByGenotypeID = new Map(data.map((row) => [row.genotypeID.toUpperCase(), row]));
    const uniqueTerms = new Map<string, string>();
    for (const term of terms) {
        const key = term.toUpperCase();
        if (!uniqueTerms.has(key)) uniqueTerms.set(key, term);
    }

    const matched: PCAPassportData[] = [];
    const unmatched: string[] = [];
    for (const [key, term] of uniqueTerms) {
        const row = rowsByGenotypeID.get(key);
        if (row) matched.push(row);
        else unmatched.push(term);
    }
    return { matched, unmatched };
}
