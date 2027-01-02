## General guidelines

- Before making any changes, check to see if the main branch is up to date with a git pull.
- Avoid killing and starting processes. The development enviroment is already set up. If it isn't ask me to start them up. 
- Avoid the use of wrapper functions to avoid the changing of existing function names.
- This is a pre-production application, backwards compatability between verions does not matter.
- Be bold with larger changes if it meaningfully improves efficiency to code readability.
- End every run with three headings: Blocked on me, Changed, Found when you to make code changes.
- Don't follow the ending rule when I am just asking questions.


## Frontend specific

- FairyBread is a desktop app. Mobile and phone-width layouts are not supported, so don't design, fix or test for them. Layouts must still work in a 1280px wide window with the sidebar open.

### shadcn

This project uses shadcn for other general purpose UI components.

When my requests require a new UI component check the shadcn skill to see if there are any existing components that can be used and then modified.

Don't use or adapt code from React Bits (free or Pro). This repo is public and GPL-3.0, and their licences don't allow republishing the components. Check the licence of any other component source before copying from it.

## Project map

Next.js 16 App Router, React 19, Tailwind 4, shadcn/reui components, Plotly, TanStack Table, nuqs for URL state.

Data flow:
1. `context/pca-data-context.tsx` reads `?file=` / `?subset=` and calls `GET /api/pca-passport-data`
2. `app/api/pca-passport-data/route.ts` calls `lib/fetchPCAPassportData.ts`
3. That fetches the PCA TSV (URLs in `config/pca-location-config.ts`), sends genotype IDs to the Genolink API in chunks, and merges passport rows with PCA rows by genotype ID. Cached for a day via Next fetch cache / `unstable_cache`
   - The route streams the PCA rows first, so the plot shows grey points (`previewRows`) while passport data loads. The final result leaves `pca` out and the client re-attaches it (`attachPcaRows`)
4. Merged rows feed the plot (`components/data-explorer/pca-plot.tsx`, traces from `lib/dataProcessing.ts`) and table (`components/data-explorer/pca-table.tsx`, filtering in `lib/filter-engine.ts` + `hooks/use-table-filters.ts`)

Where things live:
- `app/data-explorer`, `app/custom-list`, `app/settings`: the only pages. Don't add component demo pages, as they ship to the live site
- `config/`: crops and datasets, table columns and filters (columns drive the Genolink `select` param), chart palettes
- `context/`: shared client state (data, preferences, custom list, theme)
- `config/tour-steps.ts`: the first-visit tour. Steps find their control by `data-tour` attribute, so update them when moving or renaming a control
- `lib/`: pure logic. New logic that can be pure should go here with a colocated `*.test.ts`
- `components/ui`, `components/reui`: vendored component libraries. Avoid editing unless fixing a bug in them
- `lib/analytics.ts`: every custom Vercel Web Analytics event, sent with `trackEvent`. Max 2 properties per event (Vercel Pro limit)
- `lib/client-errors.ts`: browser errors, posted to `/api/client-errors` and logged as `Browser error:` in Vercel's runtime logs
- `vercel.json`: runs the server functions in Sydney (`syd1`), close to our users. Vercel's default is US East
- README covers adding crops, subsets and passport fields

## Data files

- PCA/PVE files live in the Vercel Blob store and must be named `<crop>-<release>-<subset>.<pcs|pve>.txt`, e.g. `barley-260430-all.pcs.txt`. Full format in README "Data file naming". `config/pca-location-config.test.ts` fails on non-conforming names
- `vercel blob put`/`copy` (CLI 50.x) adds a random suffix even with `--add-random-suffix false`. Upload with the `@vercel/blob` SDK and `addRandomSuffix: false` instead
- `vercel link` overwrites `.env.local`. The Blob token is the `BLOB_READ_WRITE_TOKEN` project env var (store `fairybread-pca-files` in the Plantinformatics Vercel team)
- Genolink rejects the whole request ("String format is not as expected.") if any genotype ID isn't AGG format. `lib/genolink-ids.ts` filters those out before querying. The Barley + CAIGE file has 13 such reference-variety IDs (e.g. `Fathom-B00046-11-92`) and the Wheat + CAIGE files have 27 (e.g. `Scepter-B00046-8-52`), which don't appear in the plot.
- Genolink returns `genotypeID` as an array when a request holds several genotype IDs of one accession. `accessionOfGenotypeId` accepts both forms `bun run missing-passport` lists every ID without passport data per dataset
- A dataset can cite several DOIs (`citations` array). Merged datasets list every source, primary first

## Browser tests

- `e2e/*.e2e.ts` are Playwright tests of the main flows at 1280px wide with the sidebar open. CI runs them against the production build and they block merging
- Run with `bun run build && bun run test:e2e`. They start their own server on port 43117, so the dev server is left alone. First time only: `bunx playwright install --only-shell chromium`
- `/api/pca-passport-data` is stubbed in the browser (`e2e/support`), so the route, Genolink and the PCA files aren't covered here. Update the stub when the stream's events change
- Add to them when a change adds a main flow, or fixes a layout or loading bug that `bun test` can't catch. Keep the suite small, and put pure logic in `bun test`
- Find elements by role, label or `data-tour`. Wait on what the page shows, not on a timer

## Before calling a change done

- `bun run check` (typecheck + tests) must pass. CI also runs `bun run build`
- `bun run lint` has pre-existing `no-explicit-any` errors. Don't add new ones
- Keep each feature to one PR so it can be undone with a single `git revert`