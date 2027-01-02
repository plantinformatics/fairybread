import { passportRows } from './support/dataset';
import { expect, expectPointsDrawn, expectToolbarFits, genotypeCount, test } from './support/test';

const total = passportRows.length;
const EXPLORER_URL = '/data-explorer?file=Wheat';

test('a dataset loads into the plot and table', async ({ page }) => {
  await page.goto(EXPLORER_URL);

  await expect(genotypeCount(page, total, total)).toBeVisible();
  await expect(page.getByRole('cell', { name: passportRows[0].genotypeID })).toBeVisible();
  const legend = page.locator('.js-plotly-plot .legend');
  await expect(legend).toContainText('Northern Africa (8)');
  await expect(legend).toContainText('Western Asia (12)');
  await expectPointsDrawn(page);
});

test('a table filter narrows the results and the toolbar still fits', async ({ page }) => {
  await page.goto(EXPLORER_URL);
  await expect(genotypeCount(page, total, total)).toBeVisible();

  await page.getByRole('button', { name: 'Add Filter' }).click();
  await page.getByRole('option', { name: 'Accession Number', exact: true }).click();
  // The menu takes focus back from the filter until it has closed.
  await expect(page.getByRole('option')).toHaveCount(0);
  const filterInput = page.getByPlaceholder('Filter Accession Number...');
  await filterInput.fill('AGG 90000');

  const firstGenotype = page.getByRole('cell', { name: passportRows[0].genotypeID, exact: true });
  const lastGenotype = page.getByRole('cell', { name: passportRows[total - 1].genotypeID, exact: true });
  await expect(genotypeCount(page, 9, total)).toBeVisible();
  await expect(firstGenotype).toBeVisible();
  await expect(lastGenotype).toBeHidden();

  // A long operator and group label, so the toolbar needs about as much room as one filter can.
  await page.getByRole('button', { name: 'contains', exact: true }).click();
  await page.getByRole('menuitem', { name: 'does not contain' }).click();
  await expect(genotypeCount(page, 21, total)).toBeVisible();
  await expect(firstGenotype).toBeHidden();
  await expect(lastGenotype).toBeVisible();

  const groupBy = page.locator('[data-tour="group-by"]');
  await expect(groupBy).toHaveText('Filter match');
  await groupBy.click();
  await page.getByRole('menuitemradio', { name: 'Country of Origin' }).click();
  await expect(groupBy).toHaveText('Country of Origin');
  await expectToolbarFits(page, [filterInput]);
});

test('a custom list filters the data', async ({ page }) => {
  const listed = [passportRows[2], passportRows[15], passportRows[28]];
  await page.goto('/custom-list?file=Wheat');

  await page.getByRole('textbox', { name: 'Genotype IDs or accession numbers' })
    .fill(listed.map((row) => row.genotypeID).join('\n'));
  await page.getByRole('button', { name: 'Add 3 genotypes' }).click();
  await page.getByRole('button', { name: 'View on plot' }).click();

  await expect(page).toHaveURL(/\/data-explorer\?/);
  await expect(genotypeCount(page, 3, total)).toBeVisible();
  for (const { genotypeID } of listed) {
    await expect(page.getByRole('cell', { name: genotypeID })).toBeVisible();
  }
  await expectToolbarFits(page, [page.getByText('Custom List', { exact: true }).last()]);
});

test('the loading box stays put when the points appear before the passport data', async ({ page, datasetStream }) => {
  const releasePoints = datasetStream.holdBefore('pca');
  const releasePassportData = datasetStream.holdBefore('result');
  await page.goto(EXPLORER_URL);

  const loadingBox = page.getByRole('group', { name: 'Loading progress' });
  await expect(loadingBox).toContainText('Step 1 of 4');
  const boxBefore = await loadingBox.boundingBox();

  releasePoints();
  await expect(loadingBox).toContainText('Step 2 of 4');
  await expectPointsDrawn(page);
  expect(await loadingBox.boundingBox()).toEqual(boxBefore);

  releasePassportData();
  await expect(loadingBox).toBeHidden();
  await expect(genotypeCount(page, total, total)).toBeVisible();
});
