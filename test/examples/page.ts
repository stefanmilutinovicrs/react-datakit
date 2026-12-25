import { createRequire } from 'node:module';
import type axe from 'axe-core';
import { expect, test as base, type Page } from 'playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

/** Opens the example before each test, and fails the test on a console error or an uncaught one. */
export const test = base.extend({
  page: async ({ page }, run) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(`Uncaught ${error.message}`));
    await page.goto('/');
    await run(page);
    expect(problems, 'console errors').toEqual([]);
  },
});

/** The page's axe violations. MUI's transitions have to end first: axe measures the colors on screen. */
export async function axeViolations(page: Page, skippedRules: string[] = []): Promise<string[]> {
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
  });
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async (skipped) => {
    const results = await (window as unknown as { axe: typeof axe }).axe.run({
      resultTypes: ['violations'],
      rules: Object.fromEntries(skipped.map((rule) => [rule, { enabled: false }])),
    });
    return results.violations.flatMap((v) =>
      v.nodes.map((n) => `${v.id} ${n.target.join(' ')}: ${n.failureSummary ?? ''}`),
    );
  }, skippedRules);
}
