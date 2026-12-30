import type { PCAPassportData } from '@/config/table-and-filter-config';
import { parse } from 'csv-parse/sync';

/** Columns that identify a genotype, best first. Compared with `headerKey`. */
const ID_HEADERS = ['genotypeid', 'accessionnumber'];

const headerKey = (field: string) => field.toLowerCase().replace(/[^a-z0-9]/g, '');

function parseRows(text: string): string[][] {
    // Pick a single delimiter for the whole input: tab if any line contains
    // one, otherwise comma. Plain newline-separated lists work with either.
    const delimiter = text.includes('\t') ? '\t' : ',';

    try {
        return parse(text, {
            bom: true,
            delimiter,
            trim: true,
            skip_empty_lines: true,
            relax_column_count: true,
        });
    } catch {
        // Not valid CSV, e.g. a stray quote. No ID contains quotes, so drop them all.
        return text
            .replace(/["\uFEFF]/g, '')
            .split(/\r\n|\r|\n/)
            .map((line) => line.split(delimiter).map((field) => field.trim()));
    }
}

/**
 * Parses pasted text or a file as CSV, TSV, or a plain newline-separated list and
 * returns a flat array of lookup terms.
 *
 * If the first row names a genotype ID (or accession number) column, as in a Data Explorer
 * export, only that column is read. Otherwise every field of every row is a term.
 */
export function parseInput(text: string): string[] {
    const rows = parseRows(text);
    const headers = rows[0]?.map(headerKey) ?? [];
    const idColumn = ID_HEADERS.map((name) => headers.indexOf(name)).find((index) => index !== -1);
    const fields = idColumn === undefined ? rows.flat() : rows.slice(1).map((row) => row[idColumn] ?? '');
    return fields.filter((field) => field.length > 0);
}

/**
 * Whether a link's list has IDs outside the stored one. A subset is a valid filter over the
 * stored list, and an empty stored list has nothing to conflict with.
 */
export function isConflictingList(stored: string[], incoming: string[]): boolean {
    const storedIDs = new Set(stored);
    return stored.length > 0 && incoming.some((id) => !storedIDs.has(id));
}

export type GenotypeIndex = {
    byGenotypeID: Map<string, PCAPassportData>;
    /** An accession can be genotyped more than once, so one number can have several rows. */
    byAccessionNumber: Map<string, PCAPassportData[]>;
};

/** Indexes a dataset for `matchTerms`. Build it once per dataset, as datasets hold thousands of rows. */
export function indexGenotypes(data: PCAPassportData[]): GenotypeIndex {
    const byGenotypeID = new Map<string, PCAPassportData>();
    const byAccessionNumber = new Map<string, PCAPassportData[]>();
    for (const row of data) {
        byGenotypeID.set(row.genotypeID.toUpperCase(), row);
        if (!row.accessionNumber) continue;
        const key = row.accessionNumber.toUpperCase();
        const rows = byAccessionNumber.get(key);
        if (rows) rows.push(row);
        else byAccessionNumber.set(key, [row]);
    }
    return { byGenotypeID, byAccessionNumber };
}

/**
 * Looks up terms by genotype ID, then by accession number, ignoring case. An accession number
 * matches all of the accession's genotypes. Repeated terms and genotypes are only returned once.
 */
export function matchTerms(
    terms: string[],
    { byGenotypeID, byAccessionNumber }: GenotypeIndex,
): { matched: PCAPassportData[]; unmatched: string[] } {
    const matched = new Set<PCAPassportData>();
    const unmatched = new Map<string, string>();
    for (const term of terms) {
        const key = term.toUpperCase();
        const row = byGenotypeID.get(key);
        const rows = row ? [row] : byAccessionNumber.get(key);
        if (rows) rows.forEach((match) => matched.add(match));
        else if (!unmatched.has(key)) unmatched.set(key, term);
    }
    return { matched: [...matched], unmatched: [...unmatched.values()] };
}
