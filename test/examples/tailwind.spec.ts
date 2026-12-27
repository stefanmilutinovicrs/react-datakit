import { expect, type Locator, type Page } from 'playwright/test';
import { axeViolations, test } from './page';

const owner = (page: Page) => page.getByRole('combobox', { name: 'Owner' });
const tags = (page: Page) => page.getByRole('combobox', { name: 'Tags' });
const contract = (page: Page) => page.getByRole('button', { name: /^Contract/ });
const calendar = (page: Page) => page.getByRole('dialog', { name: 'Contract' });
const chipPart = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const row = (page: Page, name: string) => page.getByRole('row', { name: new RegExp(name) });

for (const scheme of ['light', 'dark'] as const) {
  test(`axe in every state, ${scheme}`, async ({ page }) => {
    await page.getByRole('switch', { name: 'Dark mode' }).setChecked(scheme === 'dark');
    await expect(page.locator('body')).toHaveCSS('color-scheme', scheme);
    expect(await axeViolations(page)).toEqual([]);

    await owner(page).press('ArrowDown');
    await expect(page.getByRole('option')).toHaveCount(6);
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await tags(page).press('ArrowDown');
    await expect(page.getByRole('option')).toHaveCount(7);
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await contract(page).click();
    await expect(calendar(page)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');

    await chipPart(page, 'Revenue is at least').click();
    await expect(page.getByRole('menu')).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await chipPart(page, 'Revenue is at least 500').click();
    await page.getByRole('dialog').getByRole('textbox').fill('x');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('alert')).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await chipPart(page, 'Status is not Churned').click();
    await expect(page.getByRole('option')).toHaveCount(4);
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('works with the keyboard only', async ({ page }) => {
  await owner(page).focus();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('ele');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(row(page, 'Northwind Robotics')).toContainText('Elena Kim');

  await page.keyboard.press('Tab');
  await expect(contract(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-date="2026-11-09"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(contract(page)).toContainText('Nov 9 – 10, 2026');

  await page.keyboard.press('Tab');
  await expect(tags(page)).toBeFocused();
  await page.keyboard.type('beta');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(row(page, 'Northwind Robotics')).toContainText('+3');

  await page.getByRole('combobox', { name: 'Add filter' }).focus();
  await page.keyboard.type('own');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.type('elena');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Apply' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'accounts' })).toHaveText('Showing 3 of 9 accounts');
});

test('the focused field has a ring', async ({ page }) => {
  const outline = (part: Locator) => part.evaluate((element) => getComputedStyle(element).outline);
  await owner(page).focus();
  expect(await outline(page.locator('[data-dk-part="combobox-control"]', { has: owner(page) }))).toContain('2px solid');
  await tags(page).focus();
  expect(await outline(page.locator('[data-dk-part="multiselect-control"]'))).toContain('2px solid');
});

test('chips that do not fit are cut and counted', async ({ page }) => {
  const chips = page.locator('[data-dk-part="multiselect-chip"]');
  await expect(chips).toHaveCount(4);
  await expect(page.getByText('+3 more')).toBeVisible();
  const cut = await page.locator('[data-dk-part="multiselect-chips"]').boundingBox();
  const lastShown = await chips.first().boundingBox();
  if (!cut || !lastShown) throw new Error('The chips are not rendered.');
  expect(Math.abs(cut.x + cut.width - (lastShown.x + lastShown.width))).toBeLessThan(1);
  await tags(page).focus();
  await expect(page.getByText('+3 more')).toHaveCount(0);
  await expect(chips.last()).toBeInViewport({ ratio: 1 });
});

const popups: [name: string, part: string, open: (page: Page) => Promise<void>][] = [
  ['Combobox', 'combobox-popup', (page) => owner(page).press('ArrowDown')],
  ['MultiSelect', 'multiselect-popup', (page) => tags(page).press('ArrowDown')],
  ['DateRangePicker', 'daterangepicker-popover', (page) => contract(page).click()],
  ['operator menu', 'filterbar-operator-menu', (page) => chipPart(page, 'Revenue is at least').click()],
  ['value editor', 'filterbar-editor', (page) => chipPart(page, 'Status is not Churned').click()],
  ['field picker', 'combobox-popup', (page) => page.getByRole('combobox', { name: 'Add filter' }).click()],
];

for (const [width, height] of [
  [320, 640],
  [640, 360],
  [1024, 480],
] as const) {
  test(`popups stay on screen at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [name, part, open] of popups) {
      await page.reload();
      await open(page);
      await expect(page.locator(`[data-dk-part="${part}"]`), name).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    }
  });
}

test('selection and highlight show in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await owner(page).press('ArrowDown');
  await expect(page.locator('[role="option"][data-highlighted]')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('[role="option"][data-selected] svg')).toBeVisible();
  await page.keyboard.press('Escape');
  await contract(page).click();
  const start = page.locator('[data-range-start]');
  const plain = page.locator('[data-date="2026-11-03"]');
  const background = (day: Locator) => day.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await background(start)).not.toBe(await background(plain));
});

for (const scheme of ['light', 'dark'] as const) {
  test(`today's dot shows in forced colors, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme });
    // The first day is outside the contract, the others are inside it, its start and its end.
    for (const today of ['2026-12-27', '2026-12-10', '2026-11-09', '2026-12-18']) {
      await page.clock.setFixedTime(new Date(`${today}T12:00:00Z`));
      await page.reload();
      await contract(page).click();
      const day = page.locator(`[data-date="${today}"][data-today]`);
      const [dot, number] = await day.evaluate((element) => [
        getComputedStyle(element, '::after').backgroundColor,
        getComputedStyle(element).color,
      ]);
      expect(dot, today).toBe(number);
    }
  });
}
