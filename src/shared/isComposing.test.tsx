import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import { DateRangePicker } from '../daterangepicker';
import { enumField, FilterBar, multiEnumField, numberField, textField, type UntypedFilter } from '../filterbar';
import { MultiSelect } from '../multiselect';

const names = ['Ana', 'Bojan', 'Cvijeta'];
const itemToKey = (name: string) => name;
const itemToString = (name: string | null) => name ?? '';

const keys = ['Enter', 'Escape', 'Backspace', 'Tab', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'PageDown', 'PageUp'];

// Safari ends the composition before the keydown of the key that confirms it, and marks it only with keyCode 229.
const marks = [
  ['isComposing', { isComposing: true, keyCode: 0 }],
  ['keyCode 229', { isComposing: false, keyCode: 229 }],
] as const;

/** Playwright can't drive an input method, so the keydown one would send is dispatched by hand. */
function pressWhileComposing(key: string, mark: { isComposing: boolean; keyCode: number }) {
  const event = new KeyboardEvent('keydown', {
    key,
    isComposing: mark.isComposing,
    bubbles: true,
    cancelable: true,
  });
  Object.defineProperty(event, 'keyCode', { value: mark.keyCode });
  document.activeElement?.dispatchEvent(event);
  return event;
}

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const onChange = vi.fn();
const input = () => page.getByRole('combobox');
const button = (name: string) => page.getByRole('button', { name, exact: true });

const fields = [
  textField({ key: 'title', label: 'Title' }),
  numberField({ key: 'estimate', label: 'Estimate' }),
  enumField({ key: 'owner', label: 'Owner', items: names, itemToKey, itemToString }),
  multiEnumField({ key: 'team', label: 'Team', items: names, itemToKey, itemToString }),
];

const bar = (filter: UntypedFilter) => (
  <FilterBar fields={fields} defaultValue={[filter] as never} onChange={onChange} locale="en-US" />
);

interface Case {
  name: string;
  ui: ReactNode;
  /** Puts focus in the input, in a state where the keys do something. */
  prepare: () => Promise<void>;
  /** A key that still works once the composition is over. */
  after: string;
}

const cases: Case[] = [
  {
    name: 'Combobox',
    ui: (
      <Combobox items={names} itemToKey={itemToKey} itemToString={itemToString} onChange={onChange} selectOnTab>
        <Combobox.Input aria-label="Name" />
        <Combobox.Popup>
          <Combobox.List>{(name: string) => <Combobox.Option item={name}>{name}</Combobox.Option>}</Combobox.List>
        </Combobox.Popup>
      </Combobox>
    ),
    prepare: async () => {
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    },
    after: '{Enter}',
  },
  {
    name: 'closed Combobox with a value',
    ui: (
      <Combobox items={names} itemToKey={itemToKey} itemToString={itemToString} defaultValue="Ana" onChange={onChange}>
        <Combobox.Input aria-label="Name" />
      </Combobox>
    ),
    prepare: () => userEvent.click(input()),
    after: '{Escape}',
  },
  {
    name: 'MultiSelect with chips',
    ui: (
      <MultiSelect
        items={names}
        itemToKey={itemToKey}
        itemToString={itemToString}
        defaultValue={['Ana', 'Bojan']}
        onChange={onChange}
      >
        <MultiSelect.Control>
          <MultiSelect.Chips>{(name: string) => <MultiSelect.Chip>{name}</MultiSelect.Chip>}</MultiSelect.Chips>
          <MultiSelect.Input aria-label="Names" />
        </MultiSelect.Control>
        <MultiSelect.Popup>
          <MultiSelect.List>
            {(name: string) => <MultiSelect.Option item={name}>{name}</MultiSelect.Option>}
          </MultiSelect.List>
        </MultiSelect.Popup>
      </MultiSelect>
    ),
    prepare: async () => {
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}');
    },
    after: '{Backspace}',
  },
  {
    name: 'FilterBar picker',
    ui: bar({ field: 'title', op: 'is', value: 'a' }),
    prepare: () => userEvent.click(input()),
    after: '{Backspace}',
  },
  {
    name: 'text editor',
    ui: bar({ field: 'title', op: 'is', value: 'a' }),
    prepare: async () => {
      await userEvent.click(button('Title is a'));
      await userEvent.keyboard('b');
    },
    after: '{Enter}',
  },
  {
    name: 'number editor',
    ui: bar({ field: 'estimate', op: 'eq', value: 1 }),
    prepare: async () => {
      await userEvent.click(button('Estimate is 1'));
      await userEvent.keyboard('2');
    },
    after: '{Enter}',
  },
  {
    name: 'enum editor',
    ui: bar({ field: 'owner', op: 'is', value: 'Ana' }),
    prepare: async () => {
      await userEvent.click(button('Owner is Ana'));
      await userEvent.keyboard('{ArrowDown}');
    },
    after: '{Enter}',
  },
  {
    name: 'multi-enum editor without a highlighted option',
    ui: bar({ field: 'team', op: 'isAnyOf', value: ['Ana'] }),
    prepare: () => userEvent.click(button('Team is any of Ana')),
    after: '{Enter}',
  },
];

describe('keys that belong to an input method', () => {
  describe.each(marks)('marked with %s', (_, mark) => {
    it.each(cases)('do nothing in: $name', async ({ ui, prepare, after }) => {
      onChange.mockClear();
      const { container } = await render(ui);
      await prepare();
      await frame();
      const before = { html: container.innerHTML, focus: document.activeElement };
      expect(before.focus).toBeInstanceOf(HTMLInputElement);

      for (const key of keys) {
        const event = pressWhileComposing(key, mark);
        await frame();
        expect(event.defaultPrevented, `${key} is left to the input method`).toBe(false);
        expect(container.innerHTML, `${key} changes nothing`).toBe(before.html);
        expect(document.activeElement, `${key} keeps the focus`).toBe(before.focus);
      }
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.keyboard(after);
      await expect.poll(() => onChange.mock.calls.length).toBe(1);
    });

    it('do nothing in an input inside the DateRangePicker popover', async () => {
      await render(
        <DateRangePicker defaultOpen locale="en-US" timeZone="UTC">
          <DateRangePicker.Trigger />
          <DateRangePicker.Popover aria-label="Period">
            <input aria-label="Note" />
          </DateRangePicker.Popover>
        </DateRangePicker>,
      );
      await userEvent.click(page.getByRole('textbox', { name: 'Note' }));
      for (const key of ['Escape', 'Tab']) expect(pressWhileComposing(key, mark).defaultPrevented).toBe(false);
      await frame();
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await userEvent.keyboard('{Escape}');
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
