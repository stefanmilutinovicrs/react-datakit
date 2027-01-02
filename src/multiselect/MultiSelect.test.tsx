import { useState, type CSSProperties } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import '../styles/theme.css';
import { expectNoA11yViolations } from '../test/axe';
import { hydrationErrors } from '../test/hydration';
import { expectNoOptionsOnDom } from '../test/options';
import { canPressWith, press } from '../test/press';
import { multiSelectOptionKeys } from './useMultiSelect';
import {
  MultiSelect,
  type MultiSelectChipProps,
  type MultiSelectLabels,
  type MultiSelectProps,
  type UseMultiSelectReturn,
} from './index';

// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

interface User {
  id: number;
  name: string;
}

const ana: User = { id: 1, name: 'Ana' };
const bojan: User = { id: 2, name: 'Bojan' };
const cvijeta: User = { id: 3, name: 'Cvijeta' };
const dragan: User = { id: 4, name: 'Dragan' };
const users = [ana, bojan, cvijeta, dragan];

type TestProps = Omit<MultiSelectProps<User>, 'children' | 'itemToString' | 'itemToKey'> & {
  controlWidth?: number | undefined;
  hint?: string | undefined;
};

function UserMultiSelect({ controlWidth, hint, ...props }: TestProps) {
  return (
    <MultiSelect itemToString={(u) => u?.name ?? ''} itemToKey={(u) => u.id} {...props}>
      <MultiSelect.Label>Reviewers</MultiSelect.Label>
      <MultiSelect.Control style={controlWidth ? { width: controlWidth } : undefined}>
        <MultiSelect.Chips>
          {(user: User) => (
            <MultiSelect.Chip>
              {user.name}
              <MultiSelect.ChipRemove />
            </MultiSelect.Chip>
          )}
        </MultiSelect.Chips>
        <MultiSelect.ChipsOverflow>{(count) => `+${count} more`}</MultiSelect.ChipsOverflow>
        <MultiSelect.Input />
      </MultiSelect.Control>
      {hint ? <p id="hint">{hint}</p> : null}
      <MultiSelect.Popup>
        <MultiSelect.List>
          {(user: User) => <MultiSelect.Option item={user}>{user.name}</MultiSelect.Option>}
        </MultiSelect.List>
        <MultiSelect.Empty>No users found</MultiSelect.Empty>
        <MultiSelect.Loading>Searching…</MultiSelect.Loading>
      </MultiSelect.Popup>
    </MultiSelect>
  );
}

const input = () => page.getByRole('combobox', { name: 'Reviewers' });
const listbox = () => page.getByRole('listbox');
const option = (name: string) => page.getByRole('option', { name, exact: true });
const chipList = () => page.getByRole('list', { name: 'Selected' });
const chip = (name: string) => chipList().getByRole('listitem').filter({ hasText: name });
const chipNames = () =>
  chipList()
    .getByRole('listitem')
    .elements()
    .map((el) => el.firstChild?.textContent ?? '');
const activeDescendant = () => input().element().getAttribute('aria-activedescendant');

async function expectHighlighted(name: string) {
  await expect.poll(() => activeDescendant()).toBe(option(name).element().id);
}

// On mount the overflow is measured twice, since "+N more" takes room from the chips once it
// appears; WebKit takes up to 7 frames for both. It settles once 8 frames in a row agree.
async function waitForSettledOverflow() {
  const overflowState = () =>
    [...document.querySelectorAll('[data-dk-part="multiselect-chip"]')]
      .map((el) => (el.hasAttribute('data-overflow') ? 'o' : '-'))
      .join('') + (document.querySelector('[data-dk-part="multiselect-chips-overflow"]')?.textContent ?? '');
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await expect
    .poll(async () => {
      const states = new Set([overflowState()]);
      for (let i = 0; i < 8; i++) {
        await frame();
        states.add(overflowState());
      }
      return states.size;
    })
    .toBe(1);
}

async function focusInput() {
  await userEvent.click(input());
}

describe('MultiSelect', () => {
  it('passes no hook option to the DOM', async () => {
    await expectNoOptionsOnDom(async () => {
      await render(
        <MultiSelect
          data-testid="root"
          id="reviewers"
          items={users}
          loadOptions={() => Promise.resolve(users)}
          filter={() => true}
          groupBy={() => null}
          itemToString={(u) => u?.name ?? ''}
          itemToKey={(u) => u.id}
          defaultValue={[]}
          onChange={() => {}}
          debounceMs={0}
          labels={{ resultCount: (count) => `${count}` }}
          max={2}
          selectAll
          onCreate={(name) => ({ id: 99, name })}
        >
          <MultiSelect.Label>Reviewers</MultiSelect.Label>
          <MultiSelect.Input />
        </MultiSelect>,
      );
      return page.getByTestId('root').element();
    }, multiSelectOptionKeys);
  });

  describe('ARIA', () => {
    it('exposes a multi-selectable listbox connected to the input', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[bojan]} />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}');

      await expect.element(listbox()).toHaveAttribute('aria-multiselectable', 'true');
      await expect.element(input()).toHaveAttribute('aria-controls', listbox().element().id);
      await expect.element(input()).toHaveAttribute('aria-autocomplete', 'list');
      await expect.element(option('Bojan')).toHaveAttribute('aria-selected', 'true');
      await expect.element(option('Ana')).toHaveAttribute('aria-selected', 'false');
    });

    it('exposes parts as data attributes', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
      await expect.element(input()).toHaveAttribute('data-dk-part', 'multiselect-input');
      await expect.element(chip('Ana')).toHaveAttribute('data-dk-part', 'multiselect-chip');

      await focusInput();
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(listbox()).toHaveAttribute('data-dk-part', 'multiselect-list');
      await expect.element(option('Ana')).toHaveAttribute('data-dk-part', 'multiselect-option');
      await expect.element(option('Ana')).toHaveAttribute('data-selected');
    });

    it('labels the remove button of each chip', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
      await expect.element(page.getByRole('button', { name: 'Remove Ana' })).toBeInTheDocument();
    });

    it('has no axe violations when closed with chips or open', async () => {
      const screen = await render(<UserMultiSelect items={users} defaultValue={[ana, cvijeta]} />);
      await expectNoA11yViolations(screen.container);

      await focusInput();
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(listbox()).toBeVisible();
      await expectNoA11yViolations(screen.container);
    });
  });

  describe('selection', () => {
    it('Enter toggles the highlighted option and keeps the list open', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} onChange={onChange} />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

      expect(onChange).toHaveBeenLastCalledWith([bojan]);
      await expect.element(listbox()).toBeVisible();
      await expect.element(chip('Bojan')).toBeInTheDocument();
      await expectHighlighted('Bojan');

      await userEvent.keyboard('{Enter}');
      expect(onChange).toHaveBeenLastCalledWith([]);
      await expect.element(chip('Bojan')).not.toBeInTheDocument();
    });

    it('click toggles an option, keeps the list open and focus in the input', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} onChange={onChange} />);
      await focusInput();
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

      await userEvent.click(option('Cvijeta'));
      await userEvent.click(option('Ana'));
      expect(onChange).toHaveBeenLastCalledWith([cvijeta, ana]);
      await expect.element(listbox()).toBeVisible();
      await expect.element(input()).toHaveFocus();
    });

    it('clears the typed query after a selection', async () => {
      await render(<UserMultiSelect items={users} />);
      await userEvent.type(input(), 'dr');
      await expect.poll(() => page.getByRole('option').elements().length).toBe(1);

      await userEvent.keyboard('{ArrowDown}{Enter}');
      await expect.element(input()).toHaveValue('');
      await expect.poll(() => page.getByRole('option').elements().length).toBe(4);
      await expect.element(chip('Dragan')).toBeInTheDocument();
    });

    it('works uncontrolled from defaultValue', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana, dragan]} />);
      expect(chipNames()).toEqual(['Ana', 'Dragan']);
    });

    it('works controlled, and stays on the controlled value when the parent rejects a change', async () => {
      function Controlled() {
        const [value, setValue] = useState<readonly User[]>([ana]);
        return (
          <>
            <UserMultiSelect items={users} value={value} onChange={setValue} />
            <button type="button" onClick={() => setValue([])}>
              Reset
            </button>
          </>
        );
      }
      await render(<Controlled />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      expect(chipNames()).toEqual(['Ana', 'Bojan']);

      await userEvent.keyboard('{Escape}');
      await userEvent.click(page.getByRole('button', { name: 'Reset' }));
      await expect.poll(() => chipNames()).toEqual([]);
    });

    it('stays on the controlled value when the parent ignores onChange', async () => {
      await render(<UserMultiSelect items={users} value={[ana]} onChange={() => {}} />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      expect(chipNames()).toEqual(['Ana']);
    });

    it('infers the item type for onChange', () => {
      expectTypeOf<NonNullable<MultiSelectProps<User>['onChange']>>().parameter(0).toEqualTypeOf<readonly User[]>();
    });
  });

  describe('chips and keyboard', () => {
    it('names the overflow indicator through a prop getter', () => {
      expectTypeOf<UseMultiSelectReturn<User>>().toHaveProperty('getChipsOverflowProps');
    });

    it('Chip reads its item from Chips, so it takes no item prop', () => {
      expectTypeOf<MultiSelectChipProps>().not.toHaveProperty('item');
    });

    it('Backspace in an empty input removes the last chip', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} defaultValue={[ana, bojan]} onChange={onChange} />);
      await focusInput();
      await userEvent.keyboard('{Backspace}');

      expect(onChange).toHaveBeenLastCalledWith([ana]);
      expect(chipNames()).toEqual(['Ana']);
    });

    it('Backspace with text only edits the text', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} defaultValue={[ana]} onChange={onChange} />);
      await userEvent.type(input(), 'bo');
      await userEvent.keyboard('{Backspace}');

      await expect.element(input()).toHaveValue('b');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('ArrowLeft and ArrowRight move focus through the chips and back to the input', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana, bojan, cvijeta]} />);
      await focusInput();

      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(chip('Cvijeta')).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      await expect.element(chip('Ana')).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(chip('Ana')).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(chip('Bojan')).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      await expect.element(input()).toHaveFocus();
    });

    it('ArrowLeft moves the text cursor while there is text before it', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
      await userEvent.type(input(), 'bo');
      await userEvent.keyboard('{ArrowLeft}');

      await expect.element(input()).toHaveFocus();
      expect((input().element() as HTMLInputElement).selectionStart).toBe(1);
    });

    it('Backspace or Delete on a focused chip removes it and keeps focus on a neighbor', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana, bojan, cvijeta]} />);
      await focusInput();
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      await expect.element(chip('Bojan')).toHaveFocus();

      await userEvent.keyboard('{Delete}');
      expect(chipNames()).toEqual(['Ana', 'Cvijeta']);
      await expect.element(chip('Ana')).toHaveFocus();

      await userEvent.keyboard('{Backspace}');
      expect(chipNames()).toEqual(['Cvijeta']);
      await expect.element(chip('Cvijeta')).toHaveFocus();

      await userEvent.keyboard('{Backspace}');
      expect(chipNames()).toEqual([]);
      await expect.element(input()).toHaveFocus();
    });

    it('the remove button removes its chip and returns focus to the input', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana, bojan]} />);
      await userEvent.click(page.getByRole('button', { name: 'Remove Ana' }));

      expect(chipNames()).toEqual(['Bojan']);
      await expect.element(input()).toHaveFocus();
    });

    it('the remove button keeps focus where it was on mousedown', async () => {
      await render(
        <>
          <button type="button">Before</button>
          <UserMultiSelect items={users} defaultValue={[ana, bojan]} />
        </>,
      );
      const before = page.getByRole('button', { name: 'Before' });
      (before.element() as HTMLElement).focus();
      const remove = page.getByRole('button', { name: 'Remove Ana' }).element();
      const focusedAtMouseUp: (Element | null)[] = [];
      const record = () => focusedAtMouseUp.push(document.activeElement);
      remove.addEventListener('mouseup', record);
      await userEvent.click(remove);
      remove.removeEventListener('mouseup', record);

      expect(focusedAtMouseUp).toEqual([before.element()]);
      expect(chipNames()).toEqual(['Bojan']);
      await expect.element(input()).toHaveFocus();
    });

    it('chips are not tab stops; Tab goes from the input to the next control', async () => {
      await render(
        <>
          <button type="button">Before</button>
          <UserMultiSelect items={users} defaultValue={[ana, bojan]} />
          <button type="button">After</button>
        </>,
      );
      await userEvent.click(page.getByRole('button', { name: 'Before' }));
      await userEvent.tab();
      await expect.element(input()).toHaveFocus();
      await userEvent.tab();
      await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('Escape closes the list, then clears the query but keeps the chips', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
      await userEvent.type(input(), 'bo');
      await expect.element(listbox()).toBeVisible();

      await userEvent.keyboard('{Escape}');
      await expect.element(listbox()).not.toBeInTheDocument();
      await expect.element(input()).toHaveValue('bo');

      await userEvent.keyboard('{Escape}');
      await expect.element(input()).toHaveValue('');
      expect(chipNames()).toEqual(['Ana']);
    });
  });

  describe('max', () => {
    it('disables unselected options once max is reached', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} defaultValue={[ana, bojan]} max={2} onChange={onChange} />);
      await focusInput();
      await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

      await expect.element(option('Cvijeta')).toHaveAttribute('aria-disabled', 'true');
      await expect.element(option('Cvijeta')).toHaveAttribute('data-disabled');
      await expect.element(option('Ana')).not.toHaveAttribute('aria-disabled');

      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
      await expectHighlighted('Cvijeta');
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.click(option('Ana'));
      expect(onChange).toHaveBeenLastCalledWith([bojan]);
      await expect.element(option('Cvijeta')).not.toHaveAttribute('aria-disabled');
    });
  });

  describe('select all', () => {
    it('selects and deselects all filtered options', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} selectAll onChange={onChange} />);
      await userEvent.type(input(), 'an');

      await expect.element(option('Select all')).toBeVisible();
      await expect.element(option('Select all')).toHaveAttribute('aria-selected', 'false');
      await userEvent.keyboard('{ArrowDown}');
      await expectHighlighted('Select all');
      await userEvent.keyboard('{Enter}');

      expect(onChange).toHaveBeenLastCalledWith([ana, bojan, dragan]);
      expect(chipNames()).toEqual(['Ana', 'Bojan', 'Dragan']);

      await userEvent.type(input(), 'an');
      await expect.element(option('Select all')).toHaveAttribute('aria-selected', 'true');
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(onChange).toHaveBeenLastCalledWith([]);
    });

    it('keeps other selections and respects max', async () => {
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} defaultValue={[cvijeta]} selectAll max={3} onChange={onChange} />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(onChange).toHaveBeenLastCalledWith([cvijeta, ana, bojan]);
    });

    it('counts the select-all row in aria-setsize', async () => {
      await render(<UserMultiSelect items={users} selectAll />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(option('Ana')).toHaveAttribute('aria-setsize', '5');
      await expect.element(option('Ana')).toHaveAttribute('aria-posinset', '2');
    });
  });

  describe('creatable', () => {
    it('offers to create the typed value and adds the created item', async () => {
      const onCreate = vi.fn((name: string): User => ({ id: 99, name }));
      const onChange = vi.fn();
      await render(<UserMultiSelect items={users} onCreate={onCreate} onChange={onChange} />);
      await userEvent.type(input(), 'Zoran');

      await expect.element(option('Create “Zoran”')).toBeVisible();
      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(onCreate).toHaveBeenCalledExactlyOnceWith('Zoran');
      expect(onChange).toHaveBeenLastCalledWith([{ id: 99, name: 'Zoran' }]);
      expect(chipNames()).toEqual(['Zoran']);
      await expect.element(input()).toHaveValue('');
    });

    it('supports an async onCreate', async () => {
      const onCreate = vi.fn((name: string) => Promise.resolve<User>({ id: 100, name }));
      await render(<UserMultiSelect items={users} onCreate={onCreate} />);
      await userEvent.type(input(), 'Mila');
      await userEvent.keyboard('{ArrowDown}{Enter}');

      await expect.poll(() => chipNames()).toEqual(['Mila']);
    });

    it('adds nothing and reports in development when onCreate rejects', async () => {
      const error = new Error('Name taken');
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const unhandled: unknown[] = [];
      const onUnhandled = (event: PromiseRejectionEvent) => unhandled.push(event.reason);
      window.addEventListener('unhandledrejection', onUnhandled);
      try {
        const onChange = vi.fn();
        await render(<UserMultiSelect items={users} onCreate={() => Promise.reject(error)} onChange={onChange} />);
        await userEvent.type(input(), 'Mila');
        await userEvent.keyboard('{ArrowDown}{Enter}');

        await expect.poll(() => errors.mock.calls).toEqual([['react-datakit: onCreate rejected', error]]);
        expect(onChange).not.toHaveBeenCalled();
        expect(chipNames()).toEqual([]);
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(unhandled).toEqual([]);
      } finally {
        window.removeEventListener('unhandledrejection', onUnhandled);
        errors.mockRestore();
      }
    });

    it('lets the user create again after onCreate rejects', async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const onCreate = vi
        .fn<(name: string) => Promise<User>>()
        .mockRejectedValueOnce(new Error('Offline'))
        .mockImplementation((name) => Promise.resolve({ id: 101, name }));
      try {
        await render(<UserMultiSelect items={users} onCreate={onCreate} />);
        await userEvent.type(input(), 'Mila');
        await userEvent.keyboard('{ArrowDown}{Enter}');
        await expect.poll(() => errors).toHaveBeenCalledOnce();

        await userEvent.type(input(), 'Mila');
        await expect.element(option('Create “Mila”')).toBeEnabled();
        await userEvent.keyboard('{ArrowDown}{Enter}');

        expect(onCreate).toHaveBeenCalledTimes(2);
        await expect.poll(() => chipNames()).toEqual(['Mila']);
      } finally {
        errors.mockRestore();
      }
    });

    it('does not offer to create a value that already exists', async () => {
      await render(<UserMultiSelect items={users} onCreate={(name) => ({ id: 0, name })} />);
      await userEvent.type(input(), 'ana');

      await expect.element(option('Ana')).toBeVisible();
      await expect.element(page.getByRole('option', { name: /Create/ })).not.toBeInTheDocument();
    });
  });

  it('ChipRemove shows an icon hidden from screen readers, or its own children', async () => {
    await render(
      <MultiSelect items={users} defaultValue={[ana]} itemToString={(u) => u?.name ?? ''} itemToKey={(u) => u.id}>
        <MultiSelect.Label>Reviewers</MultiSelect.Label>
        <MultiSelect.Control>
          <MultiSelect.Chips>
            {(user: User) => (
              <MultiSelect.Chip>
                {user.name}
                <MultiSelect.ChipRemove />
                <MultiSelect.ChipRemove>Drop</MultiSelect.ChipRemove>
              </MultiSelect.Chip>
            )}
          </MultiSelect.Chips>
          <MultiSelect.Input />
        </MultiSelect.Control>
      </MultiSelect>,
    );
    const [icon, text] = page.getByRole('button', { name: 'Remove Ana' }).elements();
    expect(icon?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.textContent).toBe('');
    expect(text?.textContent).toBe('Drop');
  });

  describe('chips when focus is outside or inside', () => {
    const many = Array.from({ length: 8 }, (_, i): User => ({ id: i, name: `Person ${i}` }));
    const control = () => document.querySelector('[data-dk-part="multiselect-control"]');
    const allChips = () => [...document.querySelectorAll('[data-dk-part="multiselect-chip"]')];
    const indicator = () => document.querySelector('[data-dk-part="multiselect-chips-overflow"]');
    const focusedName = () => document.activeElement?.firstChild?.textContent;

    async function renderMany(props: Partial<TestProps> = {}) {
      await render(
        <>
          <UserMultiSelect items={many} defaultValue={many} controlWidth={320} {...props} />
          <button type="button">Outside</button>
        </>,
      );
      await waitForSettledOverflow();
      expect(indicator()?.textContent).toMatch(/^\+\d+ more$/);
    }

    it('keeps every chip in the accessibility tree and hides "+N more" from it while collapsed', async () => {
      await renderMany();
      expect(chipList().getByRole('listitem').elements()).toHaveLength(8);
      const hidden = allChips().filter((el) => el.hasAttribute('data-overflow'));
      expect(hidden.length).toBeGreaterThan(0);
      expect(indicator()?.textContent).toBe(`+${hidden.length} more`);
      expect(indicator()?.getAttribute('aria-hidden')).toBe('true');
      expect(page.getByText(/more$/).elements()).toHaveLength(1);

      const container = document.querySelector('[data-dk-part="multiselect-chips"]');
      const right = container?.getBoundingClientRect().right ?? 0;
      for (const el of allChips()) {
        if (!el.hasAttribute('data-overflow'))
          expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(right + 0.5);
      }
      const lastVisible = allChips()
        .filter((el) => !el.hasAttribute('data-overflow'))
        .at(-1);
      expect(right).toBeCloseTo(lastVisible?.getBoundingClientRect().right ?? 0, 0);
    });

    it('shows every chip while focus is in the component, and arrows reach all of them', async () => {
      await renderMany();
      await userEvent.click(input());
      await expect.element(page.getByText(/more$/)).not.toBeInTheDocument();
      expect(control()?.hasAttribute('data-expanded')).toBe(true);
      expect(allChips().filter((el) => el.hasAttribute('data-overflow'))).toEqual([]);
      const field = control()?.getBoundingClientRect();
      for (const el of allChips()) {
        const rect = el.getBoundingClientRect();
        expect(rect.right).toBeLessThanOrEqual((field?.right ?? 0) + 0.5);
        expect(rect.bottom).toBeLessThanOrEqual((field?.bottom ?? 0) + 0.5);
      }

      const visited: (string | null | undefined)[] = [];
      for (let i = 0; i < 8; i++) {
        await userEvent.keyboard('{ArrowLeft}');
        visited.push(focusedName());
      }
      expect(visited).toEqual(many.map((u) => u.name).reverse());
    });

    it('collapses when focus leaves, not on a click on the empty Control or popup', async () => {
      await renderMany();
      await userEvent.click(input());
      // Inside the padding, below the rounded corner, where no chip, input or option is.
      await userEvent.click(page.elementLocator(control() as Element), { position: { x: 2, y: 20 } });
      expect(control()?.hasAttribute('data-expanded')).toBe(true);

      await userEvent.keyboard('{ArrowDown}');
      const popup = document.querySelector('[data-dk-part="multiselect-popup"]');
      await userEvent.click(page.elementLocator(popup as Element), { position: { x: 2, y: 20 } });
      expect(control()?.hasAttribute('data-expanded')).toBe(true);

      await userEvent.click(page.getByRole('button', { name: 'Outside' }));
      await expect.poll(() => control()?.hasAttribute('data-expanded')).toBe(false);
      await expect.poll(() => indicator()?.textContent).toMatch(/^\+\d+ more$/);
    });

    describe('a press on what is below, which moves up when the chips collapse', () => {
      const onClick = vi.fn();

      async function renderAbove() {
        onClick.mockClear();
        await render(
          <>
            <UserMultiSelect items={many} defaultValue={many} controlWidth={320} hint="Pick any" />
            <button type="button" id="below" style={{ display: 'block', height: 20 }} onClick={onClick}>
              Below
            </button>
          </>,
        );
        await waitForSettledOverflow();
        await userEvent.click(input());
        await userEvent.keyboard('{Escape}');
        await expect.poll(() => control()?.getBoundingClientRect().height).toBeGreaterThan(60);
      }

      it.each((['mouse', 'touch', 'pen'] as const).filter(canPressWith))('clicks it with a %s', async (pointer) => {
        await renderAbove();
        await press('#below', pointer);
        await expect.poll(() => control()?.hasAttribute('data-expanded')).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(1);
      });

      it('clicks it when focus went to the body on a press inside', async () => {
        await renderAbove();
        await press('#hint', 'mouse');
        expect(document.activeElement).toBe(document.body);
        expect(control()?.hasAttribute('data-expanded')).toBe(true);
        await press('#below', 'mouse');
        await expect.poll(() => control()?.hasAttribute('data-expanded')).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(1);
      });

      it('collapses after a native drag, which ends without mouseup', async () => {
        await renderAbove();
        const below = document.querySelector('#below') as HTMLElement;
        below.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        below.focus();
        expect(control()?.hasAttribute('data-expanded')).toBe(true);
        below.dispatchEvent(new DragEvent('dragend', { bubbles: true }));
        await expect.poll(() => control()?.hasAttribute('data-expanded')).toBe(false);
      });
    });

    it('collapses on Tab, also after presses inside', async () => {
      await renderMany();
      await userEvent.click(input());
      await userEvent.click(page.elementLocator(control() as Element), { position: { x: 2, y: 20 } });
      await userEvent.keyboard('{Escape}{Tab}');
      await expect.element(page.getByRole('button', { name: 'Outside' })).toHaveFocus();
      expect(control()?.hasAttribute('data-expanded')).toBe(false);
    });

    it('keeps the popup below the field when the chips wrap', async () => {
      await renderMany();
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(listbox()).toBeVisible();
      const popup = document.querySelector('[data-dk-part="multiselect-popup"]');
      const field = control()?.getBoundingClientRect();
      expect(field?.height).toBeGreaterThan(60);
      expect(popup?.getBoundingClientRect().top).toBeGreaterThanOrEqual(field?.bottom ?? Infinity);
    });

    it('Backspace removes the last chip, which is visible, and announces it', async () => {
      const onChange = vi.fn();
      await renderMany({ onChange });
      await userEvent.click(input());
      await expect.element(chip('Person 7')).toBeVisible();
      await userEvent.keyboard('{Backspace}');
      expect(onChange).toHaveBeenLastCalledWith(many.slice(0, 7));
      await expect.element(page.getByRole('status')).toHaveTextContent('Person 7 removed');
    });

    // Reaching a cut chip scrolls the clipped row (Playwright here, a touch screen reader's tap for
    // users); expanding on mousedown reset that scroll and moved the button before mouseup.
    it('removes a cut chip with one click on its remove button while focus is outside', async () => {
      await renderMany();
      await userEvent.click(page.getByRole('button', { name: 'Outside' }));
      expect(allChips().at(-1)?.hasAttribute('data-overflow')).toBe(true);

      await userEvent.click(page.getByRole('button', { name: 'Remove Person 7' }));
      expect(chipNames()).toEqual(many.slice(0, 7).map((u) => u.name));
      await expect.element(input()).toHaveFocus();
    });

    it('announces a chip removed with its remove button', async () => {
      await renderMany();
      await userEvent.click(input());
      await userEvent.click(page.getByRole('button', { name: 'Remove Person 3' }));
      await expect.element(page.getByRole('status')).toHaveTextContent('Person 3 removed');
    });

    it('announces the same text again when two chips with the same name are removed', async () => {
      const twins: User[] = [
        { id: 1, name: 'Ana' },
        { id: 2, name: 'Ana' },
      ];
      await render(<UserMultiSelect items={twins} defaultValue={twins} />);
      await userEvent.click(input());
      const region = page.getByRole('status').element();
      await userEvent.keyboard('{Backspace}');
      await expect.element(page.getByRole('status')).toHaveTextContent('Ana removed');
      const first = region.textContent;

      const changes: MutationRecord[] = [];
      const observer = new MutationObserver((records) => changes.push(...records));
      observer.observe(region, { subtree: true, childList: true, characterData: true });
      await userEvent.keyboard('{Backspace}');
      await expect.poll(() => changes.length).toBeGreaterThan(0);
      observer.disconnect();
      expect(region.textContent.trim()).toBe('Ana removed');
      expect(region.textContent).not.toBe(first);
    });

    describe('does not repeat an old removal', () => {
      const status = () => page.getByRole('status').element().textContent.trim();

      it('after the removed option is selected again and the list closes', async () => {
        await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
        await userEvent.click(input());
        await userEvent.keyboard('{Escape}{Backspace}');
        await expect.poll(status).toBe('Ana removed');
        await userEvent.keyboard('{ArrowDown}');
        await expect.poll(status).toMatch(/results/);
        await userEvent.keyboard('{Enter}');
        await expect.element(page.getByRole('button', { name: 'Remove Ana' })).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await expect.element(input()).toHaveAttribute('aria-expanded', 'false');
        expect(status()).toBe('');
      });

      it('when the result count comes back to what it was', async () => {
        await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
        await userEvent.click(input());
        await userEvent.keyboard('{ArrowDown}');
        await expect.poll(status).toMatch(/results/);
        const count = status();
        await userEvent.keyboard('{Backspace}');
        await expect.poll(status).toBe('Ana removed');
        await userEvent.keyboard('ana');
        await expect.poll(status).toMatch(/^1 result/);
        await userEvent.clear(input());
        await expect.poll(status).toBe(count);
      });

      it('and the next removal is announced, also of the same item', async () => {
        await render(<UserMultiSelect items={users} defaultValue={[ana]} />);
        await userEvent.click(input());
        for (let i = 0; i < 2; i++) {
          await userEvent.keyboard('{Escape}{Backspace}');
          await expect.poll(status).toBe('Ana removed');
          await userEvent.keyboard('{ArrowDown}{Enter}');
          await expect.element(page.getByRole('button', { name: 'Remove Ana' })).toBeInTheDocument();
        }
      });
    });

    it('takes its texts from labels', async () => {
      await render(
        <UserMultiSelect
          items={users}
          defaultValue={[ana]}
          labels={{
            selected: 'Izabrano',
            remove: (item) => `Ukloni ${item}`,
            removed: (item) => `${item} uklonjen`,
            resultCount: (count) => `${count} rezultata`,
          }}
          debounceMs={0}
        />,
      );
      expectTypeOf<keyof MultiSelectLabels>().toEqualTypeOf<'resultCount' | 'selected' | 'remove' | 'removed'>();
      await expect.element(page.getByRole('list', { name: 'Izabrano' })).toBeInTheDocument();
      await userEvent.type(input(), 'a');
      await expect.poll(() => page.getByRole('status').element().textContent).toMatch(/^\d+ rezultata$/);
      await userEvent.click(page.getByRole('button', { name: 'Ukloni Ana' }));
      await expect.element(page.getByRole('status')).toHaveTextContent('Ana uklonjen');
    });
  });

  describe('overflow', () => {
    it('shows "+N more" instead of wrapping chips to a new line', async () => {
      const many = Array.from({ length: 8 }, (_, i): User => ({ id: i, name: `Person ${i}` }));
      await render(<UserMultiSelect items={many} defaultValue={many} controlWidth={320} />);

      const more = page.getByText(/^\+\d+ more$/);
      await expect.element(more).toBeVisible();

      const hidden = Number(/\d+/.exec(more.element().textContent)?.[0]);
      // Hidden chips are visibility: hidden, so they are out of the accessibility tree; query the DOM.
      const chips = [...document.querySelectorAll('[data-dk-part="multiselect-chip"]')];
      const overflowing = chips.filter((el) => el.hasAttribute('data-overflow'));
      expect(hidden).toBeGreaterThan(0);
      expect(overflowing).toHaveLength(hidden);

      const control = document.querySelector('[data-dk-part="multiselect-control"]');
      const chipsTop = chips[0]?.getBoundingClientRect().top;
      for (const el of chips) expect(el.getBoundingClientRect().top).toBe(chipsTop);
      expect(control?.getBoundingClientRect().height).toBeLessThan(60);
    });

    // "+N more" sits in Control next to Chips and takes width from it, so showing the indicator
    // can hide more chips; the measurement must settle instead of flipping between counts.
    it('settles on one overflow count at every width, with "+N more" next to the chips', async () => {
      const many = Array.from({ length: 8 }, (_, i): User => ({ id: i, name: `Person ${i}` }));
      const screen = await render(<UserMultiSelect items={many} defaultValue={many} controlWidth={180} />);
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      await waitForSettledOverflow();

      for (let width = 180; width <= 700; width += 26) {
        await screen.rerender(<UserMultiSelect items={many} defaultValue={many} controlWidth={width} />);
        for (let i = 0; i < 4; i++) await frame();

        const control = document.querySelector('[data-dk-part="multiselect-control"]');
        if (!control) throw new Error('No control');
        const changes: MutationRecord[] = [];
        const observer = new MutationObserver((records) => changes.push(...records));
        observer.observe(control, {
          subtree: true,
          childList: true,
          characterData: true,
          attributeFilter: ['data-overflow'],
        });
        await new Promise((resolve) => setTimeout(resolve, 120));
        observer.disconnect();
        expect(changes, `width ${width}`).toEqual([]);

        const container = document.querySelector('[data-dk-part="multiselect-chips"]');
        const chips = [...document.querySelectorAll('[data-dk-part="multiselect-chip"]')];
        const hidden = chips.filter((el) => el.hasAttribute('data-overflow'));
        const indicator = document.querySelector('[data-dk-part="multiselect-chips-overflow"]');
        const right = container?.getBoundingClientRect().right ?? 0;
        for (const el of chips) {
          if (!el.hasAttribute('data-overflow'))
            expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(right + 0.5);
        }
        expect(indicator?.textContent ?? '', `width ${width}`).toBe(hidden.length > 0 ? `+${hidden.length} more` : '');
      }
    });

    it.each([0.85, 1.15])('cuts at the last chip that fits at density %s', async (density) => {
      const many = Array.from({ length: 8 }, (_, i): User => ({ id: i, name: `Person ${i}` }));
      await render(
        <div style={{ '--dk-density': String(density) } as CSSProperties}>
          <UserMultiSelect items={many} defaultValue={many} controlWidth={320} />
        </div>,
      );
      await waitForSettledOverflow();

      const control = document.querySelector('[data-dk-part="multiselect-control"]');
      const container = document.querySelector('[data-dk-part="multiselect-chips"]');
      const chips = [...document.querySelectorAll('[data-dk-part="multiselect-chip"]')];
      const hidden = chips.filter((el) => el.hasAttribute('data-overflow'));
      const visible = chips.filter((el) => !el.hasAttribute('data-overflow'));
      expect(hidden.length).toBeGreaterThan(0);
      expect(visible.length).toBeGreaterThan(0);
      expect(document.querySelector('[data-dk-part="multiselect-chips-overflow"]')?.textContent).toBe(
        `+${hidden.length} more`,
      );

      const right = container?.getBoundingClientRect().right ?? 0;
      const controlBox = control?.getBoundingClientRect();
      const chipsTop = chips[0]?.getBoundingClientRect().top;
      for (const el of visible) {
        const box = el.getBoundingClientRect();
        expect(box.right).toBeLessThanOrEqual(right + 0.5);
        expect(box.top).toBe(chipsTop);
        expect(box.height).toBeCloseTo(24 * density, 1);
        expect(box.top).toBeGreaterThanOrEqual(controlBox?.top ?? Infinity);
        expect(box.bottom).toBeLessThanOrEqual(controlBox?.bottom ?? -Infinity);
      }
      expect(controlBox?.height).toBeCloseTo(36 * density, 0);
    });

    it('shows no overflow indicator when every chip fits', async () => {
      await render(<UserMultiSelect items={users} defaultValue={[ana]} controlWidth={400} />);
      await expect.element(chip('Ana')).toBeVisible();
      await expect.element(page.getByText(/more$/)).not.toBeInTheDocument();
    });
  });

  describe('async', () => {
    it('loads options and keeps the list open while selecting', async () => {
      const loadOptions = vi.fn((query: string) =>
        Promise.resolve(users.filter((u) => u.name.toLowerCase().includes(query.toLowerCase()))),
      );
      await render(<UserMultiSelect loadOptions={loadOptions} debounceMs={0} />);
      await userEvent.type(input(), 'dr');
      await expect.element(option('Dragan')).toBeVisible();

      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(chipNames()).toEqual(['Dragan']);
      await expect.element(listbox()).toBeVisible();
    });
  });

  describe('groups', () => {
    interface Member {
      id: number;
      name: string;
      team: string;
    }
    const members: Member[] = [
      { id: 1, name: 'Ana', team: 'Design' },
      { id: 2, name: 'Bojan', team: 'Platform' },
      { id: 3, name: 'Dana', team: 'Design' },
      { id: 4, name: 'Elena', team: 'Platform' },
    ];

    function GroupedMultiSelect(props: Omit<MultiSelectProps<Member>, 'children' | 'itemToString' | 'itemToKey'>) {
      return (
        <MultiSelect itemToString={(m) => m?.name ?? ''} itemToKey={(m) => m.id} groupBy={(m) => m.team} {...props}>
          <MultiSelect.Label>Reviewers</MultiSelect.Label>
          <MultiSelect.Control>
            <MultiSelect.Chips>
              {(member: Member) => (
                <MultiSelect.Chip>
                  {member.name}
                  <MultiSelect.ChipRemove />
                </MultiSelect.Chip>
              )}
            </MultiSelect.Chips>
            <MultiSelect.Input />
          </MultiSelect.Control>
          <MultiSelect.Popup>
            <MultiSelect.List>
              {(member: Member) => <MultiSelect.Option item={member}>{member.name}</MultiSelect.Option>}
            </MultiSelect.List>
          </MultiSelect.Popup>
        </MultiSelect>
      );
    }

    const groupLabels = () =>
      [...document.querySelectorAll('[data-dk-part="multiselect-group-label"]')].map((el) => el.textContent);

    it('renders the default GroupLabel part and groups the options', async () => {
      await render(<GroupedMultiSelect items={members} />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}');

      expect(groupLabels()).toEqual(['Design', 'Platform']);
      await expect.element(listbox()).toMatchAriaInlineSnapshot(`
        - listbox "Reviewers":
          - group "Design":
            - option "Ana"
            - option "Dana"
          - group "Platform":
            - option "Bojan"
            - option "Elena"
      `);
    });

    it('keeps Select all outside the groups, first, and skips the heading after it', async () => {
      await render(<GroupedMultiSelect items={members} selectAll />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}');
      await expectHighlighted('Select all');
      expect(option('Select all').element().closest('[role="group"]')).toBeNull();

      await userEvent.keyboard('{ArrowDown}');
      await expectHighlighted('Ana');
      await expect.element(option('Ana')).toHaveAttribute('aria-setsize', '2');
      await expect.element(option('Ana')).toHaveAttribute('aria-posinset', '1');
    });

    it('Select all selects every filtered option across groups, in the order shown', async () => {
      const onChange = vi.fn();
      await render(<GroupedMultiSelect items={members} selectAll onChange={onChange} />);
      await userEvent.type(input(), 'a');

      await expect.poll(() => groupLabels()).toEqual(['Design', 'Platform']);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(onChange).toHaveBeenLastCalledWith([members[0], members[2], members[1], members[3]]);

      await userEvent.type(input(), 'a');
      await expect.element(option('Select all')).toHaveAttribute('aria-selected', 'true');
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(onChange).toHaveBeenLastCalledWith([]);
    });

    it('filtering removes empty groups', async () => {
      await render(<GroupedMultiSelect items={members} selectAll />);
      await userEvent.type(input(), 'bo');

      await expect.poll(() => groupLabels()).toEqual(['Platform']);
      await expect.element(page.getByRole('status')).toHaveTextContent('1 result');
    });

    it('has no axe violations while open', async () => {
      const screen = await render(<GroupedMultiSelect items={members} selectAll defaultValue={members.slice(1, 2)} />);
      await focusInput();
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(listbox()).toBeVisible();
      await expectNoA11yViolations(screen.container);
    });
  });

  describe('SSR', () => {
    it('hydrates server-rendered markup without warnings', async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const tree = <UserMultiSelect items={users} defaultValue={[ana, bojan]} />;

      const container = document.createElement('div');
      container.innerHTML = renderToString(tree);
      document.body.append(container);
      const root = hydrateRoot(container, tree, { onRecoverableError: (error) => console.error(error) });

      await expect.element(page.getByRole('button', { name: 'Remove Bojan' })).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(hydrationErrors(errors)).toEqual([]);

      root.unmount();
      container.remove();
      errors.mockRestore();
    });
  });
});
