import { composeStories } from '@storybook/react-vite';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import './styles/theme.css';
import * as stories from './Styling.stories';

const { NoStyles } = composeStories(stories);

const row = ['position', 'top', 'left', 'right', 'height', 'box-sizing'];
const list = ['overflow-y'];

// CONTRIBUTING allows inline styles only for computed positions: the rows of the virtualized
// lists, the list that scrolls them, and the width MultiSelect measures for its chip overflow.
const allowed: Record<string, readonly string[]> = {
  'combobox-option': row,
  'combobox-group-label': row,
  'multiselect-option': row,
  'multiselect-group-label': row,
  'multiselect-select-all': row,
  'multiselect-create': row,
  'combobox-list': list,
  'multiselect-list': list,
  'multiselect-chips': ['--dk-chips-visible-width'],
};

function shadowRoot(): ShadowRoot {
  const root = page.getByTestId('no-styles').element().shadowRoot;
  if (!root) throw new Error('The story has no shadow root.');
  return root;
}

function inlineStyles(): string[] {
  return [...shadowRoot().querySelectorAll<HTMLElement>('[data-dk-part]')].flatMap((element) => {
    const part = element.dataset.dkPart ?? '';
    const properties = Array.from({ length: element.style.length }, (_, i) => element.style.item(i));
    return properties.filter((p) => !allowed[part]?.includes(p)).map((p) => `${part}: ${p}`);
  });
}

async function expectOnlyAllowedStyles(minParts: number) {
  await expect.poll(() => shadowRoot().querySelectorAll('[data-dk-part]').length).toBeGreaterThanOrEqual(minParts);
  expect(inlineStyles()).toEqual([]);
}

const button = (name: string | RegExp) => page.getByRole('button', { name });

// An editor with a list closes the list on the first Escape and the dialog on the next.
async function closeDialog() {
  const dialog = page.getByRole('dialog');
  for (let i = 0; i < 3 && dialog.query(); i++) await userEvent.keyboard('{Escape}');
  await expect.element(dialog).not.toBeInTheDocument();
}

describe('No styles story', () => {
  it('keeps the theme out of its shadow root', async () => {
    await render(<NoStyles />);
    const input = page.getByRole('combobox', { name: 'Assignee' });
    await expect.element(input).toBeVisible();
    expect(getComputedStyle(input.element()).borderStyle).not.toBe('none');
    const control = input.element().closest('[data-dk-part="combobox-control"]');
    expect(control && getComputedStyle(control).display).toBe('block');
  });

  // The story renders through a portal into the shadow root, not through a root of its own as
  // the shadow root tests in src/shared do, so React's events and focus are checked here again.
  describe('keyboard inside the shadow root', () => {
    const focused = (locator: ReturnType<typeof page.getByRole>) =>
      expect.poll(() => shadowRoot().activeElement === locator.element()).toBe(true);

    it('Combobox and MultiSelect', async () => {
      await render(<NoStyles />);
      const assignee = page.getByRole('combobox', { name: 'Assignee' });
      await userEvent.click(assignee);
      await userEvent.keyboard('{Control>}a{/Control}bo{ArrowDown}{Enter}');
      await expect.element(assignee).toHaveValue('Bojan Ilić');
      await expect.element(assignee).toHaveAttribute('aria-expanded', 'false');

      await userEvent.keyboard('{Tab}');
      const labels = page.getByRole('combobox', { name: 'Labels' });
      await focused(labels);
      await userEvent.keyboard('{ArrowLeft}');
      await focused(page.getByRole('listitem').filter({ hasText: 'frontend' }));
      await userEvent.keyboard('{Backspace}');
      await expect.element(page.getByRole('listitem').filter({ hasText: 'frontend' })).not.toBeInTheDocument();
    });

    it('DateRangePicker', async () => {
      await render(<NoStyles />);
      await userEvent.click(page.getByRole('combobox', { name: 'Labels' }));
      await userEvent.keyboard('{Escape}{Tab}');
      await focused(button(/^Period/));
      await userEvent.keyboard('{Enter}');
      const dialog = page.getByRole('dialog');
      await expect.element(dialog).toBeVisible();
      await focused(page.getByRole('gridcell', { name: /March 10, 2026/ }));
      await userEvent.keyboard('{ArrowRight}');
      await focused(page.getByRole('gridcell', { name: /March 11, 2026/ }));
      for (let i = 0; i < 12; i++) {
        await userEvent.keyboard('{Tab}');
        expect(dialog.element().contains(shadowRoot().activeElement)).toBe(true);
      }
      await userEvent.keyboard('{Escape}');
      await expect.element(dialog).not.toBeInTheDocument();
      await focused(button(/^Period/));
    });

    it('FilterBar', async () => {
      await render(<NoStyles />);
      await userEvent.click(button('Status is'));
      await focused(page.getByRole('menuitemradio', { name: 'is', exact: true }));
      await userEvent.keyboard('{Escape}');
      await focused(button('Status is'));
      await userEvent.keyboard('{ArrowRight}');
      await focused(button('Status is Open'));
      await userEvent.keyboard('{Enter}');
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await closeDialog();
      await focused(button('Status is Open'));
    });
  });

  describe('sets no inline styles on parts but the computed ones', () => {
    it('closed', async () => {
      await render(<NoStyles />);
      await expectOnlyAllowedStyles(40);
    });

    it('Combobox open', async () => {
      await render(<NoStyles />);
      await userEvent.click(page.getByRole('combobox', { name: 'Assignee' }));
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(page.getByRole('option', { name: 'Bojan Ilić' })).toBeInTheDocument();
      await expectOnlyAllowedStyles(40);

      await userEvent.keyboard('{Control>}a{/Control}nobody');
      await expect.element(page.getByText('No people found')).toBeInTheDocument();
      expect(inlineStyles()).toEqual([]);
    });

    it('MultiSelect open', async () => {
      await render(<NoStyles />);
      await userEvent.click(page.getByRole('combobox', { name: 'Labels' }));
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(page.getByRole('option', { name: 'docs' })).toBeInTheDocument();
      await expectOnlyAllowedStyles(40);
    });

    it('DateRangePicker open', async () => {
      await render(<NoStyles />);
      await userEvent.click(button(/^Period/));
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await expectOnlyAllowedStyles(100);
    });

    it('FilterBar menus and editors open', async () => {
      await render(<NoStyles />);
      await userEvent.click(button('Status is'));
      await expect.element(page.getByRole('menu')).toBeInTheDocument();
      await expectOnlyAllowedStyles(40);
      await userEvent.keyboard('{Escape}');

      for (const [field, value] of [
        ['Status', 'Open'],
        ['Title', 'crash'],
      ] as const) {
        await userEvent.click(button(`${field} ${field === 'Title' ? 'contains' : 'is'} ${value}`));
        await expect.element(page.getByRole('dialog')).toBeInTheDocument();
        await expectOnlyAllowedStyles(40);
        await closeDialog();
      }

      for (const field of ['Owner', 'Labels', 'Estimate', 'Created']) {
        await userEvent.click(page.getByRole('combobox', { name: 'Add filter' }));
        await expect.element(page.getByRole('option', { name: field })).toBeInTheDocument();
        await expectOnlyAllowedStyles(40);
        await userEvent.click(page.getByRole('option', { name: field }));
        await expect.element(page.getByRole('dialog')).toBeInTheDocument();
        await expectOnlyAllowedStyles(40);
        await closeDialog();
      }
    });
  });
});
