import { expect } from 'playwright/test';
import { axeViolations, test } from './page';

// The demo is also embedded in the docs, which have their own h1.
const skippedRules = ['page-has-heading-one'];

for (const theme of ['Light', 'Dark']) {
  test(`axe, ${theme.toLowerCase()}`, async ({ page }) => {
    await page.getByRole('radio', { name: theme }).check();
    expect(await axeViolations(page, skippedRules)).toEqual([]);
    const input = page.getByRole('combobox', { name: 'Assignee' });
    await input.press('ArrowDown');
    await expect(page.getByRole('option')).not.toHaveCount(0);
    expect(await axeViolations(page, skippedRules)).toEqual([]);
  });
}

test('the filters change the table', async ({ page }) => {
  const status = page.getByRole('status').filter({ hasText: 'issues' });
  const before = await status.textContent();
  await page
    .getByRole('button', { name: /^Remove/ })
    .first()
    .click();
  await expect(status).not.toHaveText(before ?? '');
});
