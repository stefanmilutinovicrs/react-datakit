import { composeStories } from '@storybook/react-vite';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import './styles/theme.css';
import * as stories from './Styling.stories';

const { NoStyles } = composeStories(stories);

describe('visual', () => {
  it('No styles', async () => {
    await render(
      <div
        data-testid="frame"
        style={{
          width: 600,
          padding: 20,
          boxSizing: 'border-box',
          colorScheme: 'light',
          background: '#ffffff',
          color: '#18181b',
          font: '14px system-ui, sans-serif',
          caretColor: 'transparent',
        }}
      >
        <NoStyles />
      </div>,
    );
    await expect.element(page.getByRole('img', { name: /^Visits/ })).toBeInTheDocument();
    await expect(page.getByTestId('frame')).toMatchScreenshot('no-styles');
  });
});
