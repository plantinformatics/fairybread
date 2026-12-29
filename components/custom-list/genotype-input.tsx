'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Copy, FileUp, ListPlus, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';

import { DataLoadError } from '@/components/data-load-error';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useCustomList } from '@/context/custom-list-context';
import { usePcaData } from '@/context/pca-data-context';
import { listMatch, trackEvent } from '@/lib/analytics';
import { copyIds } from '@/components/custom-list/copy-ids';
import { indexGenotypes, matchTerms, parseInput } from '@/lib/customListParseMatch';
import { cn } from '@/lib/utils';

const MAX_FILE_BYTES = 5_000_000;
/** Enough to spot a pattern. Copy gives the full set. */
const MAX_UNMATCHED_SHOWN = 100;

const plural = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'genotype' : 'genotypes'}`;

/**
 * Paste, type or drop IDs, checked against the loaded dataset as they change.
 * The drop zone and row checks are adapted from React Bits Pro's `wizard-8`.
 */
export function GenotypeInput() {
  const { file, dataset, rawData, isLoading, hasLoadError } = usePcaData();
  const { customList, setCustomList, inputText, setInputText } = useCustomList();
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const index = useMemo(() => indexGenotypes(rawData), [rawData]);
  // Deferred so typing stays responsive with thousands of IDs.
  const checkedText = useDeferredValue(inputText);
  const { matched, unmatched } = useMemo(() => matchTerms(parseInput(checkedText), index), [checkedText, index]);
  const matchedIds = matched.map((row) => row.genotypeID);
  const stored = new Set(customList);
  const newIds = matchedIds.filter((id) => !stored.has(id));

  const isChecking = isLoading || checkedText !== inputText;
  const hasInput = inputText.trim().length > 0;
  // Real IDs from the loaded dataset, since the format differs between crops.
  const exampleIds = isLoading ? '' : rawData.slice(0, 2).map((row) => row.genotypeID).join('\n');

  // IDs that weren't found stay in the box, ready to be corrected.
  const saveList = (ids: string[], message: string) => {
    const previous = { customList, inputText };
    trackEvent('custom_list_parsed', { dataset, match: listMatch(matched.length, unmatched.length) });
    setCustomList(ids);
    setInputText(unmatched.join('\n'));
    setFileError(null);
    toast.success(message, {
      action: {
        label: 'Undo',
        onClick: () => {
          setCustomList(previous.customList);
          setInputText(previous.inputText);
        },
      },
    });
  };

  const readFile = async (source: File) => {
    setFileError(null);
    if (source.size > MAX_FILE_BYTES) {
      setFileError(`${source.name} is over 5 MB. Try a file with just the ID column.`);
      return;
    }
    const text = await source.text();
    // Spreadsheets and other binary files contain null characters, text files don't.
    if (text.includes('\0')) {
      setFileError(`${source.name} isn't a text file. Save it as CSV and try again.`);
      return;
    }
    const terms = parseInput(text);
    if (terms.length === 0) {
      setFileError(`${source.name} has no IDs in it.`);
      return;
    }
    setInputText([inputText.trim(), ...terms].filter(Boolean).join('\n'));
  };

  return (
    <section
      className="relative overflow-hidden rounded-xl border bg-card"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
      }}
      onDrop={(event) => {
        setIsDragging(false);
        const dropped = event.dataTransfer.files[0];
        if (!dropped) return;
        event.preventDefault();
        void readFile(dropped);
      }}
    >
      <header className="flex h-12 items-center justify-between gap-2 border-b bg-muted/30 pr-2 pl-4">
        <h2 className="text-sm font-semibold tracking-tight">Add genotypes</h2>
        <Button size="sm" variant="ghost" onClick={() => fileInputRef.current?.click()}>
          <FileUp data-icon="inline-start" />
          Choose file
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values"
          className="hidden"
          aria-label="Choose a file of genotype IDs"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            if (chosen) void readFile(chosen);
            event.target.value = ''; // lets the same file be chosen again
          }}
        />
      </header>

      <div className="space-y-3 p-4">
        <Textarea
          aria-label="Genotype IDs or accession numbers"
          aria-describedby="genotype-input-help"
          className="field-sizing-fixed h-52 resize-y font-mono text-xs leading-5 md:text-xs"
          spellCheck={false}
          placeholder={exampleIds && `For example:\n${exampleIds}`}
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
        />
        <p id="genotype-input-help" className="text-xs text-muted-foreground">
          Paste genotype IDs or accession numbers, or drop a CSV, TSV or text file.
        </p>

        {fileError && (
          <p role="alert" className="flex gap-2 text-xs text-destructive">
            <CircleAlert className="mt-px size-3.5 shrink-0" />
            {fileError}
          </p>
        )}

        {hasLoadError ? (
          <DataLoadError />
        ) : (
          hasInput && (
            <div className="divide-y rounded-lg border text-sm" aria-live="polite">
              {isChecking ? (
                <p className="flex items-center gap-2 px-3 py-2.5 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  {isLoading ? `Loading ${file} data…` : 'Checking…'}
                </p>
              ) : (
                <>
                  <p className="flex items-center gap-2 px-3 py-2.5">
                    <CircleCheck
                      className={cn('size-4 shrink-0', matched.length > 0 ? 'text-primary' : 'text-muted-foreground')}
                    />
                    <span className="tabular-nums">{plural(matched.length)} found</span>
                    {matched.length > newIds.length && (
                      <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                        {(matched.length - newIds.length).toLocaleString()} already in list
                      </span>
                    )}
                  </p>
                  {unmatched.length > 0 && <UnmatchedTerms terms={unmatched} dataset={dataset} />}
                </>
              )}
            </div>
          )
        )}

        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={isChecking || newIds.length === 0}
            onClick={() => saveList([...customList, ...newIds], `Added ${plural(newIds.length)}`)}
          >
            <ListPlus data-icon="inline-start" />
            {newIds.length > 0 && !isChecking ? `Add ${plural(newIds.length)}` : 'Add to list'}
          </Button>
          {customList.length > 0 && (
            <Button
              variant="outline"
              disabled={isChecking || matchedIds.length === 0}
              onClick={() => saveList(matchedIds, `Replaced your list with ${plural(matchedIds.length)}`)}
            >
              Replace list
            </Button>
          )}
        </div>
      </div>

      {isDragging && (
        <div className="pointer-events-none absolute inset-2 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-primary bg-card/95 text-sm font-medium">
          <Upload className="size-5 text-primary" />
          Drop to read IDs from this file
        </div>
      )}
    </section>
  );
}

function UnmatchedTerms({ terms, dataset }: { terms: string[]; dataset: string }) {
  const hiddenCount = terms.length - MAX_UNMATCHED_SHOWN;

  return (
    <div className="px-3 py-2.5">
      <div className="flex items-center gap-2">
        <CircleAlert className="size-4 shrink-0 text-destructive" />
        <span className="tabular-nums">{terms.length.toLocaleString()} not found</span>
        <Button
          size="xs"
          variant="ghost"
          className="ml-auto text-muted-foreground"
          onClick={() => copyIds(terms)}
        >
          <Copy data-icon="inline-start" />
          Copy
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Not in {dataset}. Check for typos or a different crop.</p>
      <ul className="mt-2 max-h-36 overflow-y-auto font-mono text-xs leading-5">
        {terms.slice(0, MAX_UNMATCHED_SHOWN).map((term) => (
          <li key={term} className="truncate" title={term}>
            {term}
          </li>
        ))}
        {hiddenCount > 0 && (
          <li className="font-sans text-muted-foreground">and {hiddenCount.toLocaleString()} more</li>
        )}
      </ul>
    </div>
  );
}
