import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { startDatasetStream, type DatasetStream } from './dataset-stream';

/**
 * Every test gets the stubbed dataset and no access to other hosts, and fails on any uncaught
 * page error, hydration error or console error.
 */
export const test = base.extend<{ datasetStream: DatasetStream; pageErrors: string[] }>({
  datasetStream: [
    async ({ context }, provide) => {
      const stream = await startDatasetStream();
      await context.route('**/api/pca-passport-data?*', (route) => route.continue({ url: stream.url }));
      await provide(stream);
      await stream.close();
    },
    { auto: true },
  ],
  pageErrors: [
    async ({ context, page, baseURL }, provide) => {
      const errors: string[] = [];
      // React reports hydration errors as uncaught errors in production.
      page.on('pageerror', (error) => errors.push(`Uncaught: ${error.stack ?? error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`Console: ${message.text()} (${message.location().url})`);
      });
      await context.route(
        (url) => url.protocol.startsWith('http') && url.origin !== baseURL,
        (route) => {
          errors.push(`Request to another host: ${route.request().url()}`);
          return route.abort();
        },
      );
      // Vercel's analytics scripts only exist on a Vercel deployment.
      await context.route('**/_vercel/**', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));

      await provide(errors);
      expect(errors, 'errors on the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** How many pixels Plotly has drawn points on. They are on a WebGL canvas, so they have no elements to find. */
const countDrawnPixels = (page: Page) =>
  page.locator('.js-plotly-plot canvas.gl-canvas-context').evaluate((source: HTMLCanvasElement) => {
    if (source.width === 0 || source.height === 0) return 0;
    const copy = document.createElement('canvas');
    copy.width = source.width;
    copy.height = source.height;
    const context = copy.getContext('2d')!;
    context.drawImage(source, 0, 0);
    const { data } = context.getImageData(0, 0, copy.width, copy.height);
    return data.filter((value, index) => index % 4 === 3 && value > 0).length;
  });

export const expectPointsDrawn = (page: Page) => expect.poll(() => countDrawnPixels(page)).toBeGreaterThan(0);

export const genotypeCount = (page: Page, shown: number, total: number) =>
  page.getByText(`${shown} of ${total} genotypes`, { exact: true });

/** Checks the toolbar with a filter on, when it has the most in it. `filterControls` are the filter's own. */
export async function expectToolbarFits(page: Page, filterControls: Locator[]) {
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  const controls = [
    page.locator('[data-tour="filter"]'),
    ...filterControls,
    page.getByText(/^\d+ of \d+ genotypes$/),
    ...(await page.locator('[data-tour="table-tools"]').all()),
    page.locator('[data-tour="group-by"]'),
    page.getByRole('button', { name: 'Clear', exact: true }),
  ];
  const viewportWidth = page.viewportSize()!.width;
  for (const control of controls) {
    await expect(control).toBeVisible();
    const box = (await control.boundingBox())!;
    expect(box.x, `left edge of ${control}`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `right edge of ${control}`).toBeLessThanOrEqual(viewportWidth);
  }
  // The layout clips its overflow, so this alone wouldn't notice a control running off the edge.
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth, 'page width').toBeLessThanOrEqual(viewportWidth);
}
