import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { AssigneeField, IssueFilters, LabelsField, PeriodField, VisitsSparkline } from '../test/showcase';
import '../styles/theme.css';
import './fixtures/shadcn.css';
import './shadcn.css';

function Frame({ theme }: { theme: string }) {
  return (
    <div
      data-testid="frame"
      className={theme}
      style={{
        display: 'grid',
        justifyItems: 'start',
        alignContent: 'start',
        gap: 20,
        width: 760,
        height: 680,
        padding: 20,
        boxSizing: 'border-box',
        colorScheme: theme,
        background: 'var(--background)',
        color: 'var(--foreground)',
        font: '14px system-ui, sans-serif',
        caretColor: 'transparent',
      }}
    >
      <IssueFilters />
      <AssigneeField />
      <LabelsField />
      <PeriodField />
      <VisitsSparkline />
    </div>
  );
}

describe.each(['light', 'dark'])('shadcn, %s', (theme) => {
  // Each opens with the keyboard, so no pointer hovers an option.
  it.each([
    ['filterbar', 'button', 'Status is Open', '{Enter}', 'listbox'],
    ['combobox', 'combobox', 'Assignee', '{ArrowDown}{ArrowDown}', 'listbox'],
    ['multiselect', 'combobox', 'Labels', '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}', 'listbox'],
    ['daterangepicker', 'button', /^Period/, '{Enter}', 'dialog'],
  ] as const)('%s open', async (name, role, label, keys, popup) => {
    await render(<Frame theme={theme} />);
    (page.getByRole(role, { name: label, exact: true }).element() as HTMLElement).focus();
    await userEvent.keyboard(keys);
    await expect.element(page.getByRole(popup).last()).toBeVisible();
    await expect(page.getByTestId('frame')).toMatchScreenshot(`shadcn-${name}-${theme}`);
  });
});
