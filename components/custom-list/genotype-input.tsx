'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { FileUp, ListPlus } from 'lucide-react';
import { toast } from 'sonner';

import { DataLoadError } from '@/components/data-load-error';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useCustomList } from '@/context/custom-list-context';
import { usePcaData } from '@/context/pca-data-context';
import { listMatch, trackEvent } from '@/lib/analytics';
import { copyIds } from '@/components/custom-list/copy-ids';
import { indexGenotypes, matchTerms, parseInput } from '@/lib/customListParseMatch';

const MAX_FILE_BYTES = 5_000_000;
/** Enough to spot a pattern. Copy gives the full set. */
const MAX_UNMATCHED_SHOWN = 100;

const plural = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'genotype' : 'genotypes'}`;

/** Box for adding IDs by typing, pasting or dropping a file. They are matched to the loaded dataset as they change. */
export function GenotypeInput() {
  const { dataset, rawData, isLoading, hasLoadError } = usePcaData();
  const { customList, setCustomList, inputText, setInputText } = useCustomList();
  const [isFileOver, setIsFileOver] = useState(false);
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
  const alreadyListed = matched.length - newIds.length;
  const matchSummary = isChecking
    ? `Checking against ${dataset}…`
    : `${plural(matched.length)} found${alreadyListed > 0 ? `, ${alreadyListed.toLocaleString()} already in your list` : ''}`;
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
    <section className="overflow-hidden rounded-xl border bg-card">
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
          className="field-sizing-fixed h-52 resize-y font-mono text-xs leading-5 data-file-over:border-primary data-file-over:bg-primary/5 data-file-over:ring-3 data-file-over:ring-primary/30 md:text-xs"
          data-file-over={isFileOver || undefined}
          spellCheck={false}
          placeholder={exampleIds && `For example:\n${exampleIds}`}
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
          // Dragged text keeps the browser's own behaviour. Only files are handled here.
          onDragOver={(event) => {
            const hasFile = event.dataTransfer.types.includes('Files');
            if (hasFile) event.preventDefault();
            setIsFileOver(hasFile);
          }}
          onDragLeave={() => setIsFileOver(false)}
          onDrop={(event) => {
            setIsFileOver(false);
            const [dropped] = event.dataTransfer.files;
            if (dropped) {
              event.preventDefault();
              void readFile(dropped);
            }
          }}
        />
        <p id="genotype-input-help" className="text-xs text-muted-foreground">
          {isFileOver
            ? 'Drop the file to add its IDs to the box.'
            : 'Paste genotype IDs or accession numbers, or drop a CSV, TSV or text file into the box.'}
        </p>

        {fileError && (
          <Alert variant="destructive">
            <AlertDescription>{fileError}</AlertDescription>
          </Alert>
        )}

        {hasLoadError && <DataLoadError />}
        {!hasLoadError && hasInput && (
          <>
            <p role="status" className="text-sm font-medium tabular-nums">
              {matchSummary}
            </p>
            {!isChecking && unmatched.length > 0 && <UnmatchedTerms terms={unmatched} dataset={dataset} />}
          </>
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
    </section>
  );
}

function UnmatchedTerms({ terms, dataset }: { terms: string[]; dataset: string }) {
  const shown = terms.slice(0, MAX_UNMATCHED_SHOWN).join('\n');
  const hiddenCount = terms.length - MAX_UNMATCHED_SHOWN;

  return (
    <Alert role="status" className="has-data-[slot=alert-action]:pr-4">
      <AlertTitle className="tabular-nums">{terms.length.toLocaleString()} not found</AlertTitle>
      <AlertDescription className="min-w-0">
        <p>Not in {dataset}. Check for typos or a different crop.</p>
        <pre className="max-h-36 overflow-auto font-mono text-xs leading-5">{shown}</pre>
        {hiddenCount > 0 && <p className="mt-1 text-xs">and {hiddenCount.toLocaleString()} more</p>}
      </AlertDescription>
      <AlertAction>
        <Button size="xs" variant="outline" onClick={() => copyIds(terms)}>
          Copy
        </Button>
      </AlertAction>
    </Alert>
  );
}
