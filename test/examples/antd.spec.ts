import { expect, type Page } from 'playwright/test';
import { axeViolations, test } from './page';

const taskModal = (page: Page) => page.getByRole('dialog', { name: 'Build the sign-up form' });

async function openModal(page: Page) {
  await page.getByRole('button', { name: 'Edit Build the sign-up form' }).click();
  await expect(taskModal(page)).toBeVisible();
}

for (const scheme of ['light', 'dark'] as const) {
  test(`axe and the colors of the theme, ${scheme}`, async ({ page }) => {
    const surface = scheme === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)';
    // colorPrimary as the algorithm gives it, which antd's own primary button shows.
    const primary = scheme === 'dark' ? 'rgb(185, 46, 95)' : 'rgb(214, 51, 108)';
    await page.getByRole('switch', { name: 'Dark mode' }).setChecked(scheme === 'dark');
    const trigger = page.getByRole('button', { name: 'Status is not Done', exact: true });
    await expect(page.locator('[data-dk-part="filterbar-chip"]')).toHaveCSS('background-color', surface);
    expect(await axeViolations(page)).toEqual([]);
    await trigger.click();
    await expect(page.getByRole('option')).toHaveCount(3);
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');

    await openModal(page);
    const control = taskModal(page).locator('[data-dk-part="combobox-control"]');
    await expect(control).toHaveCSS('background-color', surface);
    await expect(control).toHaveCSS('border-radius', '6px');
    await expect(control).toHaveCSS('min-height', '32px');
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCSS('background-color', primary);
    const accent = await control.evaluate((element) => getComputedStyle(element).getPropertyValue('--dk-accent'));
    expect(accent).toContain(scheme === 'dark' ? '#b92e5f' : '#d6336c');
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

test('popups open above the modal, and Escape closes only the popup', async ({ page }) => {
  await openModal(page);
  const modal = taskModal(page);
  const input = modal.getByRole('combobox', { name: 'Assignee' });
  await input.press('ArrowDown');
  // A click lands on the last option only when nothing covers or clips it.
  await modal.getByRole('option').last().click();
  await expect(input).toHaveValue('Farid Haddad');
  await expect(input).toBeFocused();

  await input.press('ArrowDown');
  await expect(modal.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal.getByRole('listbox')).toHaveCount(0);
  await expect(input).toBeFocused();

  const trigger = modal.getByRole('button', { name: /^Schedule/ });
  await trigger.click();
  const calendar = page.getByRole('dialog', { name: 'Schedule' });
  await calendar.locator('[data-date="2026-10-21"]').click();
  await calendar.locator('[data-date="2026-10-28"]').click();
  await expect(trigger).toContainText('Oct 21 – 28, 2026');
  if (!(await calendar.isVisible())) await trigger.click();
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(trigger).toBeFocused();

  // antd closes with an animation, so this fails if one of the Escapes above reached the modal.
  await expect(modal).toBeVisible();
  await expect(modal).not.toHaveClass(/leave/);
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit Build the sign-up form' })).toBeFocused();
});

test('saving the modal changes the row', async ({ page }) => {
  await openModal(page);
  const input = page.getByRole('combobox', { name: 'Assignee' });
  await input.fill('ele');
  await input.press('ArrowDown');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('row', { name: /Build the sign-up form/ })).toContainText('Elena Kim');
});
