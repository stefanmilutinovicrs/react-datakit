import { expect, type Page } from 'playwright/test';
import { axeViolations, test } from './page';

const taskDialog = (page: Page) => page.getByRole('dialog', { name: 'Build the sign-up form' });

async function openDialog(page: Page) {
  await page.getByRole('button', { name: 'Edit Build the sign-up form' }).click();
  await expect(taskDialog(page)).toBeVisible();
}

for (const scheme of ['light', 'dark'] as const) {
  test(`axe and the colors of the theme, ${scheme}`, async ({ page }) => {
    await page.getByRole('switch', { name: 'Dark mode' }).setChecked(scheme === 'dark');
    const trigger = page.getByRole('button', { name: 'Status is not Done', exact: true });
    await expect(page.locator('[data-dk-part="filterbar-chip"]')).toHaveCSS(
      'background-color',
      scheme === 'dark' ? 'rgb(18, 18, 18)' : 'rgb(255, 255, 255)',
    );
    expect(await axeViolations(page)).toEqual([]);
    await trigger.click();
    await expect(page.getByRole('option')).toHaveCount(3);
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');

    await openDialog(page);
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('combobox', { name: 'Assignee' }).press('ArrowDown');
    await expect(page.getByRole('option')).toHaveCount(5);
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Schedule/ }).click();
    await expect(page.getByRole('dialog', { name: 'Schedule' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('the roles of the Combobox win over those of InputBase and MenuItem', async ({ page }) => {
  await openDialog(page);
  const input = page.getByRole('combobox', { name: 'Assignee' });
  await expect(input).toHaveClass(/MuiInputBase-input/);
  await input.press('ArrowDown');
  const items = page.locator('.MuiMenuItem-root');
  await expect(items).toHaveCount(5);
  for (const item of await items.all()) await expect(item).toHaveRole('option');
  await expect(page.getByRole('menuitem')).toHaveCount(0);
  await expect(page.getByRole('option', { selected: true })).toHaveText('Bojan Ilić');
});

test('popups open above the dialog, and Escape closes only the popup', async ({ page }) => {
  await openDialog(page);
  const dialog = taskDialog(page);
  const input = dialog.getByRole('combobox', { name: 'Assignee' });
  await input.press('ArrowDown');
  // A click lands on the last option only when nothing covers or clips it.
  await dialog.getByRole('option').last().click();
  await expect(input).toHaveValue('Farid Haddad');
  await expect(input).toBeFocused();

  await input.press('ArrowDown');
  await expect(dialog.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('listbox')).toHaveCount(0);
  await expect(input).toBeFocused();

  const trigger = dialog.getByRole('button', { name: /^Schedule/ });
  await trigger.click();
  const calendar = page.getByRole('dialog', { name: 'Schedule' });
  await calendar.locator('[data-date="2026-10-21"]').click();
  await calendar.locator('[data-date="2026-10-28"]').click();
  await expect(trigger).toContainText('Oct 21 – 28, 2026');
  if (!(await calendar.isVisible())) await trigger.click();
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit Build the sign-up form' })).toBeFocused();
});

test('saving the dialog changes the row', async ({ page }) => {
  await openDialog(page);
  const input = page.getByRole('combobox', { name: 'Assignee' });
  await input.fill('ele');
  await input.press('ArrowDown');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('row', { name: /Build the sign-up form/ })).toContainText('Elena Kim');
});
