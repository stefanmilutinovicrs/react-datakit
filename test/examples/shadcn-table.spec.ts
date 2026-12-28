import { expect, type Page } from 'playwright/test';
import { axeViolations, test } from './page';

const rows = (page: Page) => page.locator('tbody').getByRole('row');
const count = (page: Page) => page.getByRole('status').filter({ hasText: 'accounts' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const columnsMenu = (page: Page) => button(page, 'Columns');

// Base UI's open menu breaks these by design: it traps focus with focusable, aria-hidden guards, and
// its popup is a child of <body>, outside the page's landmarks.
const baseUiMenuRules = ['aria-hidden-focus', 'region'];

for (const scheme of ['light', 'dark'] as const) {
  test(`axe in every state, ${scheme}`, async ({ page }) => {
    await page.getByRole('switch', { name: 'Dark mode' }).setChecked(scheme === 'dark');
    await expect(page.locator('html')).toHaveClass(scheme === 'dark' ? 'dark' : '');
    expect(await axeViolations(page)).toEqual([]);

    await columnsMenu(page).click();
    await expect(page.getByRole('menuitemcheckbox')).toHaveCount(6);
    expect(await axeViolations(page, baseUiMenuRules)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);

    await button(page, 'Plan is not Free').click();
    await expect(page.getByRole('option')).toHaveCount(3);
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');

    await page.goto('/?filter=name.is.nobody');
    await expect(page.getByRole('cell')).toHaveText('No accounts match these filters.');
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('starts with two filters on one field and one on a hidden column', async ({ page }) => {
  await expect(page.locator('[data-dk-part="filterbar-chip"]')).toHaveCount(3);
  await expect(page.getByRole('columnheader', { name: 'Plan' })).toHaveCount(0);
  await expect(count(page)).toHaveText('14 of 20 accounts');

  await button(page, 'Remove filter MRR is less than 9,000').click();
  await expect(count(page)).toHaveText('16 of 20 accounts');
  await button(page, 'Remove filter MRR is at least 1,000').click();
  await expect(count(page)).toHaveText('17 of 20 accounts');
  await button(page, 'Remove filter Plan is not Free').click();
  await expect(count(page)).toHaveText('20 of 20 accounts');
});

test('a filter added from the keyboard goes back to page 1 and into the URL', async ({ page }) => {
  await button(page, 'Next').click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();

  await page.getByRole('combobox', { name: 'Add filter' }).focus();
  await page.keyboard.type('stat');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.type('active');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(count(page)).toHaveText('9 of 20 accounts');
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await expect(rows(page)).toHaveCount(8);
  expect(new URL(page.url()).searchParams.getAll('filter')).toEqual([
    'plan.isNot.free',
    'mrr.gte.1000',
    'mrr.lt.9000',
    'status.is.active',
  ]);
  await page.reload();
  await expect(count(page)).toHaveText('9 of 20 accounts');
});

test('Clear stays cleared after a reload', async ({ page }) => {
  await page.locator('[data-dk-part="filterbar-clear"]').click();
  await expect(count(page)).toHaveText('20 of 20 accounts');
  await page.reload();
  await expect(count(page)).toHaveText('20 of 20 accounts');
});

test('sorts by a column and keeps the filters', async ({ page }) => {
  const header = page.getByRole('columnheader', { name: 'MRR' });
  await button(page, 'MRR').click();
  await expect(header).toHaveAttribute('aria-sort', 'descending');
  await expect(rows(page).first()).toContainText('Sable Finance');
  await button(page, 'MRR').click();
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
  await expect(rows(page).first()).toContainText('Atlas Mapping');
  await expect(count(page)).toHaveText('14 of 20 accounts');
});

test('the empty row spans the visible columns', async ({ page }) => {
  await page.goto('/?filter=name.is.nobody');
  const cell = page.getByRole('cell');
  await expect(cell).toHaveAttribute('colspan', '6');
  await columnsMenu(page).click();
  await page.getByRole('menuitemcheckbox', { name: 'Plan' }).click();
  await expect(cell).toHaveAttribute('colspan', '7');
  await page.getByRole('menuitemcheckbox', { name: 'Owner' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'Status' }).click();
  await expect(cell).toHaveAttribute('colspan', '5');
});
