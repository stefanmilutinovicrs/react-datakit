import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import { DateRangePicker } from '../daterangepicker';
import { FilterBar, dateField, enumField, multiEnumField, numberField, textField } from '../filterbar';
import { MultiSelect } from '../multiselect';
import './theme.css';

interface Item {
  id: string;
}

const items: Item[] = Array.from({ length: 30 }, (_, i) => ({ id: `Item ${i + 1}` }));
const itemProps = { items, itemToString: (item: Item | null) => item?.id ?? '', itemToKey: (item: Item) => item.id };

const part = (name: string) => document.querySelector(`[data-dk-part="${name}"]`);
const segment = (name: string) => () => userEvent.click(page.getByRole('button', { name, exact: true }));
const openInput = async () => {
  await userEvent.click(page.getByRole('combobox'));
  if (!document.querySelector('[role="listbox"]')) await userEvent.keyboard('{ArrowDown}');
};

const bar = (filter: { field: string; op: string; value: unknown }) => (
  <FilterBar
    fields={[
      textField({ key: 'title', label: 'Title' }),
      numberField({ key: 'points', label: 'Points' }),
      enumField({ key: 'kind', label: 'Kind', ...itemProps }),
      multiEnumField({ key: 'labels', label: 'Labels', ...itemProps }),
      dateField({ key: 'created', label: 'Created', timeZone: 'UTC' }),
      ...items.map(({ id }) => textField({ key: id, label: id })),
    ]}
    defaultValue={[filter] as never}
  />
);

const triggers = {
  'combobox-popup': 'combobox',
  'multiselect-popup': 'multiselect',
  'daterangepicker-popover': 'daterangepicker',
  'filterbar-operator-menu': 'filterbar-chip',
  'filterbar-editor': 'filterbar-chip',
};

const popups = {
  Combobox: {
    part: 'combobox-popup',
    open: openInput,
    element: (
      <Combobox {...itemProps}>
        <Combobox.Label>Kind</Combobox.Label>
        <Combobox.Input />
        <Combobox.Popup>
          <Combobox.List>{(item: Item) => <Combobox.Option item={item}>{item.id}</Combobox.Option>}</Combobox.List>
        </Combobox.Popup>
      </Combobox>
    ),
  },
  MultiSelect: {
    part: 'multiselect-popup',
    open: openInput,
    element: (
      <MultiSelect {...itemProps} defaultValue={items.slice(0, 5)}>
        <MultiSelect.Label>Kinds</MultiSelect.Label>
        <MultiSelect.Control style={{ width: 280 }}>
          <MultiSelect.Chips>
            {(item: Item) => (
              <MultiSelect.Chip>
                {item.id}
                <MultiSelect.ChipRemove />
              </MultiSelect.Chip>
            )}
          </MultiSelect.Chips>
          <MultiSelect.Input />
        </MultiSelect.Control>
        <MultiSelect.Popup>
          <MultiSelect.List>
            {(item: Item) => <MultiSelect.Option item={item}>{item.id}</MultiSelect.Option>}
          </MultiSelect.List>
        </MultiSelect.Popup>
      </MultiSelect>
    ),
  },
  DateRangePicker: {
    part: 'daterangepicker-popover',
    open: () => userEvent.click(part('daterangepicker-trigger') as Element),
    element: (
      <DateRangePicker locale="en-US" timeZone="UTC">
        <DateRangePicker.Trigger />
        <DateRangePicker.Popover>
          <DateRangePicker.Presets aria-label="Presets" />
          <DateRangePicker.PrevMonth />
          <DateRangePicker.NextMonth />
          <DateRangePicker.Months />
        </DateRangePicker.Popover>
      </DateRangePicker>
    ),
  },
  'FilterBar picker': {
    part: 'combobox-popup',
    open: openInput,
    element: bar({ field: 'title', op: 'contains', value: 'bug' }),
  },
  'FilterBar menu': {
    part: 'filterbar-operator-menu',
    open: () => userEvent.click(part('filterbar-operator') as Element),
    element: bar({ field: 'points', op: 'eq', value: 3 }),
  },
  'text editor': {
    part: 'filterbar-editor',
    open: segment('Title contains bug'),
    element: bar({ field: 'title', op: 'contains', value: 'bug' }),
  },
  'enum editor': {
    part: 'filterbar-editor',
    open: segment('Kind is Item 3'),
    element: bar({ field: 'kind', op: 'is', value: 'Item 3' }),
  },
  'multiEnum editor': {
    part: 'filterbar-editor',
    open: () => userEvent.click(part('filterbar-value') as Element),
    element: bar({ field: 'labels', op: 'isAnyOf', value: ['Item 3'] }),
  },
  'date editor': {
    part: 'daterangepicker-popover',
    open: () => userEvent.click(part('filterbar-value') as Element),
    element: bar({ field: 'created', op: 'between', value: { start: '2026-03-01', end: '2026-03-14' } }),
  },
} satisfies Record<string, { part: keyof typeof triggers; open: () => Promise<void>; element: ReactNode }>;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const align = { start: 'flex-start', center: 'center', end: 'flex-end' };
const edges = ['start', 'center', 'end'] as const;

describe('popups fit the window (default theme)', () => {
  const initial = { width: window.innerWidth, height: window.innerHeight };
  afterEach(() => page.viewport(initial.width, initial.height));

  describe.each(Object.entries(popups))('%s', (_, { element, open, part: name }) => {
    it.each(['ltr', 'rtl'])('%s', async (dir) => {
      await page.viewport(360, 640);
      await render(
        <div dir={dir} data-testid="frame" style={{ position: 'fixed', inset: 16, display: 'flex' }}>
          <div style={{ minWidth: 0 }}>{element}</div>
        </div>,
      );
      await open();
      await expect.poll(() => part(name)).not.toBeNull();
      const frame = page.getByTestId('frame').element() as HTMLElement;
      const popup = part(name) as HTMLElement;

      const trigger = part(triggers[name]) as HTMLElement;

      const outside: string[] = [];
      const covered: string[] = [];
      popup.style.display = 'none';
      for (const width of [320, 360, 900]) {
        for (const height of [320, 380, 420, 640]) {
          await page.viewport(width, height);
          for (const block of edges) {
            for (const inline of edges) {
              frame.style.alignItems = align[block];
              frame.style.justifyContent = align[inline];
              // After a frame without a box the popup forgets the fallback that fitted at the previous place.
              await nextFrame();
              popup.style.display = '';
              const box = popup.getBoundingClientRect();
              const field = trigger.getBoundingClientRect();
              popup.style.display = 'none';
              const at = `${width}x${height}, ${block} ${inline}: ${JSON.stringify(box)}`;
              if (box.left < 0 || box.top < 0 || box.right > width || box.bottom > height) outside.push(at);
              const fitsBeside = box.height + 6 <= Math.max(field.top, height - field.bottom);
              if (fitsBeside && box.top < field.bottom && box.bottom > field.top) covered.push(at);
            }
          }
        }
      }
      expect(covered).toEqual([]);
      expect(outside).toEqual([]);
    });
  });

  // A transform makes the dialog the containing block of fixed popups, as in shadcn/ui's Dialog.
  it('the list stays below the field, past the edge of a small transformed dialog', async () => {
    await page.viewport(900, 640);
    const { element, open } = popups.Combobox;
    await render(<div style={{ transform: 'translateX(0)', width: 300, height: 200, padding: 20 }}>{element}</div>);
    await open();
    const box = (part('combobox-popup') as Element).getBoundingClientRect();
    expect(box.top).toBeCloseTo((part('combobox') as Element).getBoundingClientRect().bottom + 6, 0);
    expect(box.height).toBeGreaterThan(280);
  });
});
