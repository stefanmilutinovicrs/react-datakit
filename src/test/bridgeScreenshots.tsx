import type { ComponentType, CSSProperties, ReactNode } from 'react';
import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { AllComponents } from './showcase';

/** The layout of the element with `data-testid="frame"`, which the screenshots show. */
export const frameStyle: CSSProperties = {
  display: 'grid',
  justifyItems: 'start',
  alignContent: 'start',
  gap: 20,
  width: 760,
  height: 680,
  padding: 20,
  boxSizing: 'border-box',
  font: '14px system-ui, sans-serif',
  caretColor: 'transparent',
};

/** Screenshots of a bridge in one theme, one with each popup open. */
export function testBridgeScreenshots(bridge: string, theme: string, Frame: ComponentType<{ children: ReactNode }>) {
  // Each opens with the keyboard, so no pointer hovers an option.
  it.each([
    ['filterbar', 'button', 'Status is Open', '{Enter}', 'listbox'],
    ['combobox', 'combobox', 'Assignee', '{ArrowDown}{ArrowDown}', 'listbox'],
    ['multiselect', 'combobox', 'Labels', '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}', 'listbox'],
    ['daterangepicker', 'button', /^Period/, '{Enter}', 'dialog'],
  ] as const)('%s open', async (name, role, label, keys, popup) => {
    await render(
      <Frame>
        <AllComponents />
      </Frame>,
    );
    (page.getByRole(role, { name: label, exact: true }).element() as HTMLElement).focus();
    await userEvent.keyboard(keys);
    await expect.element(page.getByRole(popup).last()).toBeVisible();
    await expect(page.getByTestId('frame')).toMatchScreenshot(`${bridge}-${name}-${theme}`);
  });
}
