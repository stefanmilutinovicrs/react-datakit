import { composeStories } from '@storybook/react-vite';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import '../styles/theme.css';
import * as stories from './IssueTracker.stories';

const { Default } = composeStories(stories);

// These screenshots are also the README images, so the frame is wider than the theme's.
describe('visual', () => {
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-12T12:00:00Z') });
    await page.viewport(1440, 1160);
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  it.each(['light', 'dark'])('Issue tracker demo, %s', async (theme) => {
    await render(
      <div
        data-testid="frame"
        data-dk-theme={theme}
        style={{ width: 1400, font: '14px system-ui, sans-serif', caretColor: 'transparent' }}
      >
        <Default />
      </div>,
    );
    await expect.element(page.getByRole('table', { name: 'Issues' })).toBeVisible();
    await expect(page.getByTestId('frame')).toMatchScreenshot(`demo-${theme}`);
  });
});
