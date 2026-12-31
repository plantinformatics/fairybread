# Fairybread handover

For the developer taking over Fairybread. Read this first, then the [README](./README.md) (features, adding crops and subsets, file naming) and [AGENTS.md](./AGENTS.md) (project map and gotchas). This doc covers what those don't: access, the data update process end to end, and open work.

Snapshot as of 15 December 2026, release [v1.5.0](https://github.com/plantinformatics/fairybread/releases/tag/v1.5.0).

## Day one checklist

1. Get admin on the GitHub repo [plantinformatics/fairybread](https://github.com/plantinformatics/fairybread)
2. Get added to the Plantinformatics Vercel team, which owns the project and its Blob store (see [Accounts and access](#accounts-and-access))
3. Get access to the PostHog project
4. Clone, then:
   ```bash
   bun install
   vercel link           # pick the Plantinformatics team, then fairybread. Overwrites .env.local
   vercel env pull       # PostHog vars. The app runs without them, analytics just won't send
   bun run dev           # http://localhost:3000 -> /data-explorer
   bun run check         # typecheck + tests, must pass before merging
   ```
5. Load Wheat in the dev app once. A cold load takes a few minutes (see [issue #12](https://github.com/plantinformatics/fairybread/issues/12)); after that it's cached for a day

## Accounts and access

| Service | What it's for | Where | Current owner | Handover action |
|---|---|---|---|---|
| GitHub | Code, PRs, issues, releases, CI | `plantinformatics/fairybread` (public) | Admins: `kennyAgricultureVic`, `Don-Isdale`, `gabrielkg` | Add the new developer as admin |
| Vercel project | Hosting, preview deploys per PR, prod on merge to `main` | Project `fairybread` in team `plantinformatics-15d995b0` | Plantinformatics team | Add the new developer to the team. If an old checkout's `vercel` commands say the project was deleted or transferred, rerun `vercel link` |
| Vercel Blob store | Hosts the PCA/PVE `.txt` files | Store `fairybread-pca-files`, `https://tfcdpwukmn3plbia.public.blob.vercel-storage.com` | Plantinformatics team | Comes with team access. The old `PCA-files` store is still in `kennyAgricultureVic`'s personal scope. See [Retiring the old Blob store](#retiring-the-old-blob-store) |
| Domain | `fairybread.plantinformatics.io` | DNS for `plantinformatics.io` is managed outside this repo | plantinformatics | Confirm who controls DNS. The domain is verified on the Vercel project |
| PostHog | Product analytics and client exceptions | US cloud. Proxied through `/ingest/*` (`next.config.ts`) | `kennyAgricultureVic` | Invite the new developer or move the project to an org |
| Genolink API | Passport data from Genesys | `https://genolink.plantinformatics.io/api/genesys/accession/query` | plantinformatics | No key needed. Know who to contact when it's down or rejects IDs |
| Harvard Dataverse | Source of the PCA datasets (DOIs in README) | dataverse.harvard.edu | AGG / CAIGE data teams | Nothing to transfer. New releases arrive from here |

### Environment variables (Vercel)

| Name | Envs | Used by |
|---|---|---|
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | Preview, Production | `instrumentation-client.ts` |
| `NEXT_PUBLIC_POSTHOG_HOST` | Preview, Production | `lib/posthog-server.ts` |
| `BLOB_READ_WRITE_TOKEN` | All | Not read by the app. It's the write token for `fairybread-pca-files`, used only when uploading data files |
| `PCAFile_READ_WRITE_TOKEN` | All | Nothing. It's the write token for the old store. Delete it when that store is retired |

No secrets are needed to run the app locally.

## How deploys work

- Every PR gets a Vercel preview deploy and a GitHub Actions run (`.github/workflows/ci.yml`: typecheck, tests, lint, build)
- Merging to `main` deploys to production. There's no manual promote step
- Releases are GitHub releases with `vX.Y.Z` tags, written by hand after a batch of merged PRs
- Data is cached for a day (Next fetch cache + `unstable_cache`, tagged per crop/subset). After changing a data file, clear it from `/settings` (refresh cached data) rather than waiting. `?nocache=1` on `/data-explorer` bypasses the cache for one load

## Data update process

Use this when AGG or CAIGE publish a new release, or someone wants a new crop or subset.

1. **Get the files.** You need a PCA coordinates file (tab-separated, `IID` column of genotype IDs plus `PC1`–`PC10`) and optionally a PVE file (one proportion per line, PC1 first). These come from whoever ran the PCA on the Dataverse release
2. **Name them** `<crop>-<release>-<subset>.<pcs|pve>.txt`, e.g. `barley-260430-all.pcs.txt`. Merged datasets name every source: `wheat-260619-plus-caige-260918.pcs.txt`. Full rules in README "Data file naming"
3. **Upload to Blob with the SDK, not the CLI.** `vercel blob put` (CLI 50.x) adds a random suffix to the file name even with `--add-random-suffix false`, which breaks the URL. `@vercel/blob` isn't a dependency of the app, so run it from a scratch folder:
   ```bash
   mkdir /tmp/blob-upload && cd /tmp/blob-upload && bun add @vercel/blob
   cat > upload.ts <<'EOF'
   import { put } from '@vercel/blob';
   import { basename } from 'node:path';
   for (const path of process.argv.slice(2)) {
     const blob = await put(basename(path), Bun.file(path), { access: 'public', addRandomSuffix: false, allowOverwrite: true });
     console.log(blob.url);
   }
   EOF
   BLOB_READ_WRITE_TOKEN=<token> bun upload.ts ~/data/barley-260430-all.pcs.txt ~/data/barley-260430-all.pve.txt
   ```
   Get `BLOB_READ_WRITE_TOKEN` from Vercel → Project → Settings → Environment Variables. `vercel link` overwrites `.env.local`, so don't keep it there
4. **Point the config at it.** Edit `config/pca-location-config.ts`: add or update the crop/subset entry with `blobUrl('<file name>')` and its `citations` (title + DOI; merged datasets list every source, primary first). See README "Adding a new crop" / "Adding a subset"
5. **Update the README** Data Sources table
6. **Check it**:
   ```bash
   bun run check                                  # includes the file-name test
   bun run missing-passport <Crop> "<Subset>"     # writes logs/missing-passport-*.tsv
   ```
   Look through the missing-passport TSV. Non-AGG IDs (reference varieties like `Fathom-B00046-11-92`) are expected and skipped, since Genolink rejects the whole request if any ID isn't AGG format. A large number of other missing IDs usually means Genesys hasn't loaded that release yet
7. **Open a PR**, check the preview deploy loads the dataset, merge, then refresh the cache for that crop from `/settings` in production

Old files stay in the Blob store. Delete them once nothing in `config/pca-location-config.ts` references them.

### Retiring the old Blob store

The 16 files the app uses were copied to the Plantinformatics store on 15 December 2026. The old store's other files aren't referenced on `main` and weren't copied. Once the config change pointing at the new store ([#45](https://github.com/plantinformatics/fairybread/pull/45)) is live in production:

1. Rebase open branches onto `main`. Branches and preview deploys from before the change still read the old store
2. Delete the `PCA-files` store from the personal scope
3. Delete the `PCAFile_READ_WRITE_TOKEN` env var from the project

## Open work and known issues

### Open PR

- **[#26 Centralise view URL params in `lib/view-url.ts`](https://github.com/plantinformatics/fairybread/pull/26)**: has conflicts with `main`. It's step 1 of making Data Explorer views buildable as URLs outside React (e.g. by an agent). Rebase and finish it, or close it if that direction is dropped

### Open issues

- **[#12 Very long load times](https://github.com/plantinformatics/fairybread/issues/12)**: biggest user-facing problem. A cold Wheat load takes 2–3 minutes. Parallel Genolink paging (#23) and a progress spinner (#25) helped. The rest is Genolink response time and payload size. Ideas: precompute the merged dataset to Blob on a schedule instead of joining on request, or slim the `select` fields
- **[#18 OR filters](https://github.com/plantinformatics/fairybread/issues/18)**: filters only combine with AND. Logic lives in `lib/filter-engine.ts`
- **[#17 Colouring in the custom list view](https://github.com/plantinformatics/fairybread/issues/17)**
- **[#15 Per-crop defaults](https://github.com/plantinformatics/fairybread/issues/15)**: e.g. a different default group-by per crop

### Known issues and tech debt

- **Lint is clean now** (0 errors, 3 warnings) but CI still runs it with `continue-on-error: true`. Make it blocking
- **`notes.md`** lists bugs an AI review found in vendored `components/ui` files (hydration mismatch in `useIsMobile`, `Button` dropping `className`, `BadgeButton` rendering a span, `useCardContext` never throwing). None are confirmed as user-visible yet
- **Shared URL state is marked unstable** in the README. Old links can break when params change. #26 is the start of fixing this
- **Genolink quirks** (also in AGENTS.md): it returns `genotypeID` as an array when one accession has several genotype IDs, and passport rows are merged per accession, not per genotype ID
- **Missing passport data**: Barley + CAIGE has 13 and Wheat + CAIGE has 27 reference-variety IDs that never show in the plot. This is by design
- **Stale remote branches**: about 20 merged feature branches are still on `origin`. Safe to delete
- **Vercel CLI** on the old machine is 50.x. Newer versions may fix the Blob random-suffix bug. Recheck before relying on the SDK workaround forever

## Where to look in the code

| You want to change | Start here |
|---|---|
| Which datasets exist | `config/pca-location-config.ts` |
| Table columns, filters, Genolink fields | `config/table-and-filter-config.tsx` |
| Chart colours | `config/chart-config.ts` |
| Fetch, merge and caching | `lib/fetchPCAPassportData.ts`, `lib/cache-tags.ts`, `app/api/pca-passport-data/route.ts` |
| Plot traces | `lib/dataProcessing.ts`, `components/data-explorer/pca-plot.tsx` |
| Filtering | `lib/filter-engine.ts`, `hooks/use-table-filters.ts` |
| Custom list matching | `lib/customListParseMatch.ts`, `app/custom-list` |
| Cache refresh UI | `app/settings` |

Pages other than `data-explorer`, `custom-list` and `settings` under `app/` are component demos and can be deleted.
