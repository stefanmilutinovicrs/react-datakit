import { composeStories } from '@storybook/react-vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import '../styles/theme.css';
import { expectNoA11yViolations } from '../test/axe';
import * as stories from './IssueTracker.stories';
import { defaultFilters, issues, matches, type IssueFilter } from '../../examples/issue-tracker/src/issues';

const { Default } = composeStories(stories);

const count = (filters: readonly IssueFilter[]) =>
  issues.filter((issue) => filters.every((filter) => matches(issue, filter))).length;
const summary = () => page.getByRole('status').filter({ hasText: /^Showing/ });
const bodyRows = () => page.getByRole('table', { name: 'Issues' }).getByRole('row').filter({ hasText: /^DK-/ });
const statusIsDone: IssueFilter = { field: 'status', op: 'is', value: 'done' };
const otherDefaults = defaultFilters.slice(1);

let original = '';
beforeEach(() => {
  original = window.location.href;
});
afterEach(() => {
  window.history.replaceState(null, '', original);
});

async function statusToIs() {
  (page.getByRole('button', { name: 'Status is not', exact: true }).element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('menu')).toBeVisible();
  await userEvent.keyboard('{ArrowUp}{Enter}');
}

describe('Issue tracker demo', () => {
  it('is a table with a caption, column headers and a visible row count', async () => {
    await render(<Default />);
    const table = page.getByRole('table', { name: 'Issues' });
    await expect.element(table).toBeVisible();
    expect(table.getByRole('columnheader').elements()).toHaveLength(10);
    await expect.element(summary()).toHaveTextContent(`Showing ${count(defaultFilters)} of 40 issues`);
    expect(bodyRows().elements()).toHaveLength(count(defaultFilters));
  });

  it('updates the rows, the count and the URL when a filter changes', async () => {
    await render(<Default />);
    await statusToIs();

    const withDone = count([statusIsDone, ...otherDefaults]);
    await expect.element(summary()).toHaveTextContent(`Showing ${withDone} of 40 issues`);
    expect(bodyRows().elements()).toHaveLength(withDone);
    expect(new URLSearchParams(window.location.search).getAll('filter')).toEqual([
      'status.is.done',
      'labels.isAnyOf.frontend,a11y',
      'estimate.lte.5',
    ]);

    await userEvent.click(page.getByRole('button', { name: 'Remove filter Status is Done' }));
    await expect.element(summary()).toHaveTextContent(`Showing ${count(otherDefaults)} of 40 issues`);
    expect(new URLSearchParams(window.location.search).getAll('filter')).toEqual([
      'labels.isAnyOf.frontend,a11y',
      'estimate.lte.5',
    ]);
  });

  it('reads the filters from the URL', async () => {
    window.history.replaceState(null, '', '?filter=status.is.done');
    await render(<Default />);
    await expect.element(summary()).toHaveTextContent(`Showing ${count([statusIsDone])} of 40 issues`);
  });

  it('edits the assignee of an issue in the panel', async () => {
    await render(<Default />);
    const first = bodyRows().first();
    await userEvent.click(first.getByRole('button'));
    const id = (first.element().querySelector('td')?.textContent ?? '').trim();
    await expect.element(page.getByRole('heading', { name: `Edit ${id}` })).toBeVisible();

    await userEvent.click(page.getByRole('combobox', { name: 'Assignee' }));
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.click(page.getByRole('option', { name: 'Farid Haddad' }));
    await expect.element(first.getByRole('cell', { name: 'Farid Haddad' })).toBeVisible();
  });

  it('has no axe violations, before and after a filter change', async () => {
    const screen = await render(<Default />);
    await statusToIs();
    await expect
      .element(summary())
      .toHaveTextContent(`Showing ${count([statusIsDone, ...otherDefaults])} of 40 issues`);
    await expectNoA11yViolations(screen.container);
  });

  // Firefox crashes when a role+name locator resolves after axe-core has read
  // ariaLabelledByElements in the page. Fixed in Firefox 163; remove this skip once
  // Playwright ships a Firefox 163+ build.
  // https://github.com/microsoft/playwright/issues/43967
  // https://bugzilla.mozilla.org/show_bug.cgi?id=2090055
  it.skipIf(server.browser === 'firefox')('has no axe violations with the menu and the pickers open', async () => {
    const screen = await render(<Default />);
    (page.getByRole('button', { name: 'Status is not', exact: true }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menu')).toBeVisible();
    await expectNoA11yViolations(screen.container);
    await userEvent.keyboard('{Escape}');

    for (const name of ['Assignee', 'Labels']) {
      await userEvent.click(page.getByRole('combobox', { name }));
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(page.getByRole('listbox')).toBeVisible();
      await expectNoA11yViolations(screen.container);
      await userEvent.keyboard('{Escape}');
    }
  });
});
