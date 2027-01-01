import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import { DateRangePicker } from '../daterangepicker';
import { FilterBar, dateField, enumField, textField } from '../filterbar';
import { MultiSelect } from '../multiselect';
import { Sparkline } from '../sparkline';
import { contrast, isTransparent, mix, toHex, toRgb, type Rgb } from '../test/color';
import { emulateMedia } from '../test/media';
import './theme.css';

interface Item {
  id: string;
}

const items: Item[] = [{ id: 'bug' }, { id: 'feature' }, { id: 'docs' }];
const itemProps = { itemToString: (item: Item | null) => item?.id ?? '', itemToKey: (item: Item) => item.id };

function Select({ id = 'select' }: { id?: string }) {
  return (
    <Combobox items={items} defaultValue={items[0]} {...itemProps} data-testid={id}>
      <Combobox.Label>Kind</Combobox.Label>
      <Combobox.Input data-testid={`${id}-input`} />
      <Combobox.Popup>
        <Combobox.List>{(item: Item) => <Combobox.Option item={item}>{item.id}</Combobox.Option>}</Combobox.List>
      </Combobox.Popup>
    </Combobox>
  );
}

function Multi({ id = 'multi' }: { id?: string }) {
  return (
    <MultiSelect items={items} defaultValue={items.slice(0, 2)} {...itemProps}>
      <MultiSelect.Label>Labels</MultiSelect.Label>
      <MultiSelect.Control data-testid={`${id}-control`}>
        <MultiSelect.Chips>
          {(item: Item) => (
            <MultiSelect.Chip data-testid={`${id}-chip-${item.id}`}>
              {item.id}
              <MultiSelect.ChipRemove />
            </MultiSelect.Chip>
          )}
        </MultiSelect.Chips>
        <MultiSelect.Input data-testid={`${id}-input`} />
      </MultiSelect.Control>
      <MultiSelect.Popup>
        <MultiSelect.List>
          {(item: Item) => <MultiSelect.Option item={item}>{item.id}</MultiSelect.Option>}
        </MultiSelect.List>
      </MultiSelect.Popup>
    </MultiSelect>
  );
}

const march = { start: new Date('2026-03-10T00:00:00Z'), end: new Date('2026-03-14T23:59:59.999Z') };

function Picker({ defaultValue = march }: { defaultValue?: typeof march }) {
  return (
    <DateRangePicker locale="en-US" timeZone="UTC" defaultValue={defaultValue} defaultOpen>
      <DateRangePicker.Label>Period</DateRangePicker.Label>
      <DateRangePicker.Trigger />
      <DateRangePicker.Popover>
        <DateRangePicker.Presets aria-label="Presets" />
        <DateRangePicker.PrevMonth />
        <DateRangePicker.NextMonth />
        <DateRangePicker.Months />
      </DateRangePicker.Popover>
    </DateRangePicker>
  );
}

const barFields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({ key: 'kind', label: 'Kind', items, ...itemProps }),
  dateField({ key: 'created', label: 'Created', timeZone: 'UTC' }),
];

function Bar() {
  return <FilterBar fields={barFields} defaultValue={[{ field: 'kind', op: 'is', value: 'bug' }]} />;
}

function find(selector: string): Element {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Nothing matches ${selector}.`);
  return element;
}

const part = (name: string) => find(`[data-dk-part="${name}"]`);
const day = (date: string) => find(`[data-date="${date}"]`);
const styleOf = (id: string) => getComputedStyle(page.getByTestId(id).element());
const accent = (color: string) => ({ '--dk-accent': color }) as CSSProperties;

// Browsers round color-mix() channels differently by at most one step.
function expectColor(actual: string, expected: Rgb | string) {
  const a = toRgb(actual);
  const b = typeof expected === 'string' ? toRgb(expected) : expected;
  const distance = Math.max(...a.map((channel, i) => Math.abs(channel - (b[i] ?? 0))));
  expect(distance, `${toHex(actual)} is not rgb(${b.join(' ')})`).toBeLessThanOrEqual(1);
}

async function openMulti() {
  await userEvent.click(page.getByTestId('multi-input'));
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(page.getByRole('listbox')).toBeVisible();
}

/** Reads the painted color at viewport coordinates over the months, from a screenshot. */
async function paintedMonths(): Promise<(x: number, y: number) => Rgb> {
  const months = part('daterangepicker-months');
  const base64 = await page.elementLocator(months).screenshot({ save: false });
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No 2D canvas context.');
  context.drawImage(image, 0, 0);

  const origin = months.getBoundingClientRect();
  const scale = image.width / origin.width;
  return (x, y) => {
    const left = Math.floor((x - origin.left) * scale);
    const top = Math.floor((y - origin.top) * scale);
    const [r = 0, g = 0, b = 0] = context.getImageData(left, top, 1, 1).data;
    return [r, g, b];
  };
}

/** The sides of the day's red focus ring that something paints over. */
async function coveredSides(date: string): Promise<string[]> {
  const colorAtPoint = await paintedMonths();
  const box = day(date).getBoundingClientRect();
  const isRing = (x: number, y: number) => {
    const [r, g, b] = colorAtPoint(x, y);
    return r > 200 && g < 60 && b < 60;
  };
  // The 2px ring starts 2px from the day, so its middle is 3px away; the corners are rounded.
  const along = [0.3, 0.5, 0.7];
  const sides = {
    top: along.map((t) => isRing(box.left + box.width * t, box.top - 3)),
    right: along.map((t) => isRing(box.right + 3, box.top + box.height * t)),
    bottom: along.map((t) => isRing(box.left + box.width * t, box.bottom + 3)),
    left: along.map((t) => isRing(box.left - 3, box.top + box.height * t)),
  };
  return Object.entries(sides)
    .filter(([, points]) => points.includes(false))
    .map(([side]) => side);
}

describe('theme', () => {
  afterEach(() => emulateMedia({ colorScheme: null, forcedColors: null }));

  describe('light, dark and auto', () => {
    it('follows prefers-color-scheme by default', async () => {
      await emulateMedia({ colorScheme: 'light' });
      await render(<Select />);
      expectColor(styleOf('select-input').backgroundColor, '#ffffff');
      expectColor(styleOf('select-input').color, '#18181b');
      await emulateMedia({ colorScheme: 'dark' });
      expectColor(styleOf('select-input').backgroundColor, '#18181b');
      expectColor(styleOf('select-input').color, '#fafafa');
    });

    it.each(['light', 'dark'] as const)(
      'data-dk-theme forces a subtree on a %s system, and can be nested',
      async (os) => {
        await emulateMedia({ colorScheme: os });
        await render(
          <div data-dk-theme="dark">
            <Select id="dark" />
            <div data-dk-theme="light">
              <Select id="light" />
              <div data-dk-theme="dark">
                <Select id="dark-again" />
              </div>
            </div>
          </div>,
        );
        expectColor(styleOf('dark-input').backgroundColor, '#18181b');
        expectColor(styleOf('light-input').backgroundColor, '#ffffff');
        expectColor(styleOf('dark-again-input').backgroundColor, '#18181b');
      },
    );

    it('never sets color-scheme outside the components', async () => {
      await render(
        <div data-dk-theme="dark" data-testid="app">
          <Select />
        </div>,
      );
      expect(getComputedStyle(document.documentElement).colorScheme).toBe('normal');
      expect(styleOf('app').colorScheme).toBe('normal');
      expect(styleOf('select').colorScheme).toBe('dark');
    });

    it('labels use the text color of the app around them', async () => {
      await emulateMedia({ colorScheme: 'dark' });
      await render(
        <div style={{ color: 'rgb(1, 2, 3)' }}>
          <Select />
        </div>,
      );
      const label = getComputedStyle(part('combobox-label'));
      expect(label.color).toBe('rgb(1, 2, 3)');
      expect(label.fontSize).toBe('13px');
      expect(label.fontWeight).toBe('500');
    });
  });

  describe('accent', () => {
    it.each([
      ['indigo', '#4f46e5', '#6061ef'],
      ['teal', '#0f766e', '#0e8177'],
      ['violet', '#7c3aed', '#8650f3'],
      ['blue', '#2563eb', '#2b6bee'],
    ] as const)('%s is a preset with a light and a dark shade', async (name, light, dark) => {
      const picker = (theme: 'light' | 'dark') => (
        <div data-dk-accent={name} data-dk-theme={theme}>
          <Picker />
        </div>
      );
      const screen = await render(picker('light'));
      expectColor(getComputedStyle(day('2026-03-10')).backgroundColor, light);
      expectColor(getComputedStyle(day('2026-03-10')).color, '#ffffff');
      await screen.rerender(picker('dark'));
      expectColor(getComputedStyle(day('2026-03-10')).backgroundColor, dark);
      expectColor(getComputedStyle(day('2026-03-10')).color, '#ffffff');
    });

    it('is indigo by default', async () => {
      await render(
        <div data-dk-theme="light">
          <Picker />
        </div>,
      );
      expectColor(getComputedStyle(day('2026-03-10')).backgroundColor, '#4f46e5');
    });

    it('a nested preset wins over an outer one, and --dk-accent wins over the preset of its element', async () => {
      await render(
        <div data-dk-theme="light" data-dk-accent="teal">
          <Multi id="teal" />
          <div data-dk-accent="violet">
            <Multi id="violet" />
          </div>
          <div data-dk-accent="violet" style={accent('#be185d')}>
            <Multi id="custom" />
          </div>
        </div>,
      );
      expectColor(styleOf('teal-chip-bug').backgroundColor, mix('#0f766e', 0.12, '#ffffff'));
      expectColor(styleOf('violet-chip-bug').backgroundColor, mix('#7c3aed', 0.12, '#ffffff'));
      expectColor(styleOf('custom-chip-bug').backgroundColor, mix('#be185d', 0.12, '#ffffff'));
    });

    it.each([
      ['light', '#ffffff'],
      ['dark', '#18181b'],
    ] as const)('--dk-accent on a %s subtree recolors everything derived from it', async (theme, surface) => {
      await render(
        <div data-dk-theme={theme} style={accent('#be185d')}>
          <Multi />
          <Picker />
        </div>,
      );
      const subtle = mix('#be185d', 0.12, surface);
      const text = theme === 'light' ? mix('#be185d', 0.8, '#18181b') : mix('#be185d', 0.55, '#ffffff');
      expectColor(styleOf('multi-chip-bug').backgroundColor, subtle);
      expectColor(styleOf('multi-chip-bug').color, text);
      expectColor(getComputedStyle(day('2026-03-12')).backgroundColor, subtle);
      expectColor(getComputedStyle(day('2026-03-12')).color, text);
      expectColor(getComputedStyle(day('2026-03-14')).backgroundColor, '#be185d');
      expectColor(getComputedStyle(part('daterangepicker-custom-preset')).backgroundColor, subtle);
      expectColor(getComputedStyle(part('daterangepicker-custom-preset')).color, text);
    });

    it('derived tokens can be set on a subtree', async () => {
      const style = { '--dk-accent-subtle': '#ffe4e6', '--dk-accent-text': '#881337', '--dk-surface': '#fffbeb' };
      await render(
        <div data-dk-theme="light" style={style as CSSProperties}>
          <Multi />
        </div>,
      );
      expectColor(styleOf('multi-chip-bug').backgroundColor, '#ffe4e6');
      expectColor(styleOf('multi-chip-bug').color, '#881337');
      expectColor(styleOf('multi-control').backgroundColor, '#fffbeb');
    });
  });

  describe('radius', () => {
    it('popups and lists stay at 12px or less whatever --dk-radius is', async () => {
      await render(
        <div style={{ '--dk-radius': '999px' } as CSSProperties}>
          <Multi />
          <Picker />
        </div>,
      );
      expect(styleOf('multi-control').borderRadius).toBe('999px');
      expect(parseFloat(getComputedStyle(part('daterangepicker-popover')).borderRadius)).toBeLessThanOrEqual(12);
      await userEvent.keyboard('{Escape}');
      await openMulti();
      for (const name of ['multiselect-popup', 'multiselect-list', 'multiselect-option']) {
        expect(parseFloat(getComputedStyle(part(name)).borderRadius), name).toBeLessThanOrEqual(12);
      }
    });

    it('defaults to 8px for controls, 10px for popups, 6px for options and chips', async () => {
      await render(<Multi />);
      await openMulti();
      expect(styleOf('multi-control').borderRadius).toBe('8px');
      expect(getComputedStyle(part('multiselect-popup')).borderRadius).toBe('10px');
      expect(getComputedStyle(part('multiselect-option')).borderRadius).toBe('6px');
      expect(styleOf('multi-chip-bug').borderRadius).toBe('6px');
    });

    it('FilterBar chips follow --dk-radius; its menu and editor stay at 12px or less', async () => {
      await render(
        <div style={{ '--dk-radius': '999px' } as CSSProperties}>
          <Bar />
        </div>,
      );
      expect(getComputedStyle(part('filterbar-chip')).borderRadius).toBe('997px');
      await userEvent.click(page.getByRole('button', { name: 'Kind is', exact: true }));
      expect(parseFloat(getComputedStyle(part('filterbar-operator-menu')).borderRadius)).toBeLessThanOrEqual(12);
      await userEvent.keyboard('{Escape}');
      await userEvent.click(page.getByRole('button', { name: 'Kind is bug' }));
      expect(parseFloat(getComputedStyle(part('filterbar-editor')).borderRadius)).toBeLessThanOrEqual(12);
    });
  });

  describe('focus', () => {
    const indicators = (id: string) => {
      const { boxShadow, outlineStyle } = styleOf(id);
      return Number(boxShadow !== 'none') + Number(outlineStyle !== 'none');
    };

    it('a focused input has an accent border and exactly one 3px ring', async () => {
      await render(
        <div data-dk-theme="light" style={accent('#be185d')}>
          <Select />
        </div>,
      );
      await userEvent.click(page.getByTestId('select-input'));
      expectColor(styleOf('select-input').borderTopColor, '#be185d');
      expect(styleOf('select-input').boxShadow).toContain('0px 0px 0px 3px');
      expect(indicators('select-input')).toBe(1);
      expect(indicators('select')).toBe(0);
    });

    it('MultiSelect shows the ring on the control only', async () => {
      await render(
        <div data-dk-theme="light" style={accent('#be185d')}>
          <Multi />
        </div>,
      );
      await userEvent.click(page.getByTestId('multi-input'));
      expectColor(styleOf('multi-control').borderTopColor, '#be185d');
      expect(indicators('multi-control')).toBe(1);
      expect(indicators('multi-input')).toBe(0);
    });

    it('a focused FilterBar segment has exactly one ring, inside the segment', async () => {
      await render(
        <div data-dk-theme="light" style={accent('#be185d')}>
          <Bar />
        </div>,
      );
      // A keyboard focus: Firefox doesn't match :focus-visible when script moves focus after a click.
      await userEvent.tab();
      const operator = getComputedStyle(part('filterbar-operator'));
      expect(operator.outlineStyle).toBe('solid');
      expect(operator.outlineOffset).toBe('-2px');
      expectColor(operator.outlineColor, '#be185d');
      expect(operator.boxShadow).toBe('none');
      expect(getComputedStyle(part('filterbar-chip')).outlineStyle).toBe('none');
    });

    it('the date segment of a FilterBar is a segment: one ring inside it, and its popover stays at 12px or less', async () => {
      await render(
        <div data-dk-theme="light" style={{ ...accent('#be185d'), '--dk-radius': '999px' } as CSSProperties}>
          <FilterBar
            fields={barFields}
            defaultValue={[{ field: 'created', op: 'between', value: { start: '2026-03-01', end: '2026-03-14' } }]}
          />
        </div>,
      );
      await userEvent.tab();
      await userEvent.keyboard('{ArrowRight}');
      const value = getComputedStyle(part('filterbar-value'));
      expect(value.outlineStyle).toBe('solid');
      expect(value.outlineOffset).toBe('-2px');
      expect(value.boxShadow).toBe('none');
      expect(value.borderTopWidth).toBe('0px');
      await userEvent.keyboard('{Enter}');
      expect(parseFloat(getComputedStyle(part('daterangepicker-popover')).borderRadius)).toBeLessThanOrEqual(12);
    });

    describe.each(['ltr', 'rtl'])('the whole ring of a day is visible, %s', (dir) => {
      const range = { start: new Date('2026-03-10T00:00:00Z'), end: new Date('2026-03-25T23:59:59.999Z') };

      const initial = { width: window.innerWidth, height: window.innerHeight };
      afterEach(() => page.viewport(initial.width, initial.height));

      async function renderRange() {
        await page.viewport(900, 700);
        await render(
          <div dir={dir} data-dk-theme="light" style={{ '--dk-ring': '#ff0000' } as CSSProperties}>
            <Picker defaultValue={range} />
          </div>,
        );
      }

      async function focusDay(date: string) {
        (day(date) as HTMLElement).focus();
        await expect.poll(() => day(date).matches(':focus-visible')).toBe(true);
      }

      it.each([
        ['start', '2026-03-10'],
        ['middle', '2026-03-17'],
        ['last day before the end', '2026-03-24'],
        ['end', '2026-03-25'],
      ])('at the %s of a range', async (_, date) => {
        await renderRange();
        await focusDay(date);
        expect(await coveredSides(date)).toEqual([]);
      });

      it.each([
        ['start', '2026-03-10'],
        ['end', '2026-03-25'],
      ])('and the %s of a range keeps its background', async (_, date) => {
        await renderRange();
        await focusDay(date);
        const colorAtPoint = await paintedMonths();
        const box = day(date).getBoundingClientRect();
        for (const t of [0.25, 0.75]) {
          const painted = colorAtPoint(box.left + box.width * t, box.top + box.height * 0.15);
          expectColor(`rgb(${painted.join(' ')})`, getComputedStyle(day(date)).backgroundColor);
        }
      });

      it('in a hover preview', async () => {
        await renderRange();
        await focusDay('2026-03-11');
        await userEvent.keyboard('{Enter}');
        await userEvent.hover(day('2026-03-26'));
        await expect.poll(() => day('2026-03-26').hasAttribute('data-range-end')).toBe(true);
        expect(await coveredSides('2026-03-11')).toEqual([]);
      });

      it.each([
        ['next', '2026-03-05'],
        ['below', '2026-03-11'],
      ])('when the day %s is hovered', async (_, hovered) => {
        await renderRange();
        await focusDay('2026-03-04');
        await userEvent.hover(day(hovered));
        expect(await coveredSides('2026-03-04')).toEqual([]);
      });
    });

    // Playwright can't emulate forced colors in WebKit, which has no forced colors mode.
    it.skipIf(server.browser === 'webkit')('forced colors replace the ring with one outline', async () => {
      await emulateMedia({ forcedColors: 'active' });
      await render(
        <>
          <Select />
          <Multi />
        </>,
      );
      await userEvent.click(page.getByTestId('select-input'));
      expect(styleOf('select-input').outlineStyle).toBe('solid');
      await userEvent.click(page.getByTestId('multi-input'));
      expect(styleOf('multi-control').outlineStyle).toBe('solid');
      expect(styleOf('multi-input').outlineStyle).toBe('none');
    });
  });

  it.skipIf(server.browser === 'webkit')("forced colors keep today's dot visible at both ends of a range", async () => {
    await emulateMedia({ forcedColors: 'active' });
    // Over midnight, the picker and the test would see different todays.
    const today = new Date('2026-03-18T00:00:00Z');
    vi.useFakeTimers({ toFake: ['Date'], now: today });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const daysFromToday = (days: number) => new Date(today.getTime() + days * 86_400_000);
    const date = today.toISOString().slice(0, 10);
    const systemColor = (name: string) => {
      const probe = document.createElement('span');
      probe.style.cssText = `forced-color-adjust: none; color: ${name}`;
      document.body.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    };
    const dot = () => getComputedStyle(day(date), '::after').backgroundColor;

    for (const [start, end, color] of [
      [0, 2, 'HighlightText'],
      [-2, 0, 'HighlightText'],
      [-2, 2, 'CanvasText'],
    ] as const) {
      const range = { start: daysFromToday(start), end: new Date(daysFromToday(end + 1).getTime() - 1) };
      const screen = await render(<Picker defaultValue={range} />);
      expect(dot(), `today in a range from ${start} to ${end} days`).toBe(systemColor(color));
      await screen.unmount();
    }
    expect(systemColor('HighlightText')).not.toBe(systemColor('CanvasText'));
  });

  it('a selected option keeps the text color', async () => {
    await render(
      <div data-dk-theme="light">
        <Select />
      </div>,
    );
    await userEvent.click(page.getByTestId('select-input'));
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    expect(toHex(getComputedStyle(find('[data-dk-part="combobox-option"][data-selected]')).color)).toBe('#18181b');
  });

  it.each([
    ['light', '#6f6f78'],
    ['dark', '#a1a1aa'],
  ])('group headings are muted, 12px and weight 500 in %s', async (theme, muted) => {
    await render(
      <div data-dk-theme={theme}>
        <Combobox items={items} {...itemProps} groupBy={(item) => (item.id === 'bug' ? 'Fixes' : 'Work')}>
          <Combobox.Label>Kind</Combobox.Label>
          <Combobox.Input data-testid="grouped-input" />
          <Combobox.Popup>
            <Combobox.List>{(item: Item) => <Combobox.Option item={item}>{item.id}</Combobox.Option>}</Combobox.List>
          </Combobox.Popup>
        </Combobox>
      </div>,
    );
    await userEvent.click(page.getByTestId('grouped-input'));
    await userEvent.keyboard('{ArrowDown}');
    const heading = getComputedStyle(part('combobox-group-label'));
    expect(toHex(heading.color)).toBe(muted);
    expect(heading.fontSize).toBe('12px');
    expect(heading.fontWeight).toBe('500');
  });

  it('uses weights 400 and 500 only', async () => {
    const screen = await render(
      <>
        <Select />
        <Multi />
        <Picker />
        <Bar />
      </>,
    );
    const weights = new Set([...screen.container.querySelectorAll('*')].map((el) => getComputedStyle(el).fontWeight));
    expect([...weights].sort()).toEqual(['400', '500']);
  });
});

const outputs = [
  'accent',
  'on-accent',
  'accent-subtle',
  'accent-text',
  'surface',
  'muted',
  'border',
  'text',
  'text-muted',
  'background',
  'ring',
  'shadow',
] as const;

// What a part paints with: on-accent is read straight from its input, the rest from the private value.
const privateOf = (name: (typeof outputs)[number]) => (name === 'on-accent' ? '--dk-on-accent' : `--_dk-${name}`);

/** A custom property as a computed color where `element` reads it; transparent when it isn't set. */
function colorAt(element: Element, variable: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable}, transparent)`;
  element.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

const scheme = (element: Element) => getComputedStyle(element).getPropertyValue('--dk-scheme').trim();

/** Each output read on `scope` equals what the part `id` inside it resolves. */
function expectOutputsOf(scope: Element, id: string) {
  const part = page.getByTestId(id).element();
  for (const name of outputs) {
    const output = colorAt(scope, `--dk-color-${name}`);
    expect(isTransparent(output), `--dk-color-${name} is set`).toBe(false);
    expect(output, `--dk-color-${name}`).toBe(colorAt(part, privateOf(name)));
  }
}

describe('theme tokens', () => {
  afterEach(() => emulateMedia({ colorScheme: null }));

  it.each(['light', 'dark'] as const)('outputs on :root follow a %s system', async (os) => {
    await emulateMedia({ colorScheme: os });
    await render(<Select />);
    expect(scheme(document.documentElement)).toBe(os);
    expectOutputsOf(document.body, 'select');
    expectColor(colorAt(document.body, '--dk-color-surface'), os === 'light' ? '#ffffff' : '#18181b');
    expectColor(colorAt(document.body, '--dk-color-background'), os === 'light' ? '#ffffff' : '#09090b');
  });

  it.each(['light', 'dark'] as const)(
    'outputs follow nested data-dk-theme and data-dk-accent on a %s system',
    async (os) => {
      await emulateMedia({ colorScheme: os });
      await render(
        <div data-dk-theme="dark" data-testid="dark">
          <Select id="in-dark" />
          <div data-dk-accent="teal" data-testid="teal">
            <Select id="in-teal" />
            <div data-dk-theme="light" data-testid="light">
              <Select id="in-light" />
            </div>
          </div>
        </div>,
      );
      expectOutputsOf(page.getByTestId('dark').element(), 'in-dark');
      expectOutputsOf(page.getByTestId('teal').element(), 'in-teal');
      expectOutputsOf(page.getByTestId('light').element(), 'in-light');
      expect(scheme(page.getByTestId('teal').element())).toBe('dark');
      expect(scheme(page.getByTestId('light').element())).toBe('light');
      expectColor(colorAt(page.getByTestId('teal').element(), '--dk-color-accent'), '#0e8177');
      expectColor(colorAt(page.getByTestId('light').element(), '--dk-color-accent'), '#0f766e');
      expectColor(colorAt(page.getByTestId('light').element(), '--dk-color-ring'), '#0f766e');
    },
  );

  it('data-dk-theme="inherit" keeps the scheme and accent around it and re-resolves inputs set on it', async () => {
    const inputs = { '--dk-surface': '#fffbeb', '--dk-ring': '#be185d', '--dk-background': '#1c1917' };
    await render(
      <div data-dk-theme="dark" data-dk-accent="teal">
        <div data-dk-theme="inherit" data-testid="inherit" style={inputs as CSSProperties}>
          <Select id="inside" />
        </div>
      </div>,
    );
    const scope = page.getByTestId('inherit').element();
    expectOutputsOf(scope, 'inside');
    expect(scheme(scope)).toBe('dark');
    expectColor(colorAt(scope, '--dk-color-accent'), '#0e8177');
    expectColor(colorAt(scope, '--dk-color-surface'), '#fffbeb');
    expectColor(colorAt(scope, '--dk-color-ring'), '#be185d');
    expectColor(colorAt(scope, '--dk-color-background'), '#1c1917');
    expectColor(colorAt(scope, '--dk-color-text'), '#fafafa');
  });

  it('setting an output changes no part', async () => {
    const red = Object.fromEntries(outputs.map((name) => [`--dk-color-${name}`, 'red'])) as CSSProperties;
    const tree = () => (
      <>
        <Select />
        <Multi />
        <Picker />
        <Bar />
      </>
    );
    await render(
      <>
        <style>{`[data-testid='outputs'] [data-dk-part] { ${outputs.map((name) => `--dk-color-${name}: red;`).join(' ')} --dk-scheme: dark; }`}</style>
        <div data-dk-theme="light" data-testid="reference">
          {tree()}
        </div>
        <div data-dk-theme="light" data-testid="outputs" style={{ ...red, '--dk-scheme': 'dark' } as CSSProperties}>
          {tree()}
        </div>
        <div data-testid="away" style={{ position: 'fixed', right: 0, bottom: 0, width: 4, height: 4, zIndex: 1 }} />
      </>,
    );
    // The pointer may rest where an earlier test left it, on a part that then shows its hover.
    await userEvent.hover(page.getByTestId('away'));
    const properties = [
      'color',
      'background-color',
      'border-top-color',
      'border-bottom-color',
      'box-shadow',
      'outline-color',
      'color-scheme',
      'fill',
      'stroke',
    ];
    const paint = (id: string) =>
      [...page.getByTestId(id).element().querySelectorAll('[data-dk-part]')].map((element) => {
        const style = getComputedStyle(element);
        return [element.getAttribute('data-dk-part'), ...properties.map((p) => style.getPropertyValue(p))];
      });
    const reference = paint('reference');
    expect(reference.length).toBeGreaterThan(20);
    expect(paint('outputs')).toEqual(reference);
  });

  it.each(['light', 'dark'] as const)(
    'text and muted text on --dk-color-background reach 4.5:1 in %s',
    async (theme) => {
      await render(<div data-dk-theme={theme} data-testid="page" />);
      const scope = page.getByTestId('page').element();
      const background = colorAt(scope, '--dk-color-background');
      for (const name of ['text', 'text-muted'] as const) {
        const ratio = contrast(colorAt(scope, `--dk-color-${name}`), background);
        expect(ratio, `${name} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});

describe('component variables', () => {
  const variables = {
    '--dk-popup-z-index': '1300',
    '--dk-popup-offset': '12px',
    '--dk-popup-radius': '3px',
    '--dk-list-max-height': '100px',
    '--dk-field-min-width': '20rem',
    '--dk-daterangepicker-day-size': '40px',
    '--dk-daterangepicker-month-gap': '50px',
    '--dk-filterbar-value-max-width': '5rem',
    '--dk-filterbar-editor-width': '22rem',
    '--dk-sparkline-stroke-width': '3px',
    '--dk-sparkline-area-opacity': '0.4',
    '--dk-sparkline-marker-size': '9px',
  } as CSSProperties;

  const gapBelow = (above: Element, below: Element) =>
    below.getBoundingClientRect().top - above.getBoundingClientRect().bottom;

  function Line() {
    return (
      <Sparkline data={[1, 3, 2]} label="Sales">
        <Sparkline.Area />
        <Sparkline.Line />
        <Sparkline.Marker at="last" />
      </Sparkline>
    );
  }

  it('the MultiSelect follows variables set on an ancestor', async () => {
    await render(
      <div style={variables}>
        <Multi />
      </div>,
    );
    await openMulti();
    const popup = getComputedStyle(part('multiselect-popup'));
    expect(popup.zIndex).toBe('1300');
    expect(popup.borderRadius).toBe('3px');
    expect(getComputedStyle(part('multiselect-list')).maxHeight).toBe('100px');
    expect(gapBelow(part('multiselect'), part('multiselect-popup'))).toBeCloseTo(12, 0);
    expect(getComputedStyle(part('multiselect')).minWidth).toBe('320px');
  });

  it('the DateRangePicker follows variables set on an ancestor', async () => {
    await render(
      <div style={variables}>
        <Picker />
      </div>,
    );
    const popover = getComputedStyle(part('daterangepicker-popover'));
    expect(popover.zIndex).toBe('1300');
    expect(popover.borderRadius).toBe('3px');
    expect(gapBelow(part('daterangepicker-trigger'), part('daterangepicker-popover'))).toBeCloseTo(12, 0);
    expect(getComputedStyle(part('daterangepicker-trigger')).minWidth).toBe('320px');
    expect(getComputedStyle(part('daterangepicker-months')).columnGap).toBe('50px');
    const box = day('2026-03-11').getBoundingClientRect();
    expect(box.width).toBeCloseTo(40, 1);
    expect(box.height).toBeCloseTo((40 * 8) / 9, 1);
  });

  it('the FilterBar follows variables set on an ancestor', async () => {
    await render(
      <div style={variables}>
        <Bar />
      </div>,
    );
    expect(getComputedStyle(part('filterbar-value')).maxWidth).toBe('80px');
    await userEvent.click(page.getByRole('button', { name: 'Kind is', exact: true }));
    const menu = getComputedStyle(part('filterbar-operator-menu'));
    expect(menu.zIndex).toBe('1300');
    expect(menu.borderRadius).toBe('3px');
    expect(gapBelow(part('filterbar-chip'), part('filterbar-operator-menu'))).toBeCloseTo(12, 0);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(page.getByRole('button', { name: 'Kind is bug' }));
    const editor = getComputedStyle(part('filterbar-editor'));
    expect(editor.width).toBe('352px');
    expect(editor.borderRadius).toBe('3px');
    expect(getComputedStyle(part('combobox-list')).maxHeight).toBe('100px');
  });

  it('the Sparkline follows variables set on an ancestor', async () => {
    await render(
      <div style={variables}>
        <Line />
      </div>,
    );
    expect(getComputedStyle(part('sparkline-line')).strokeWidth).toBe('3px');
    expect(getComputedStyle(part('sparkline-area')).fillOpacity).toBe('0.4');
    expect(getComputedStyle(part('sparkline-marker')).strokeWidth).toBe('9px');
  });

  it('keeps the defaults when nothing is set', async () => {
    await render(
      <>
        <Picker />
        <Line />
      </>,
    );
    const popover = getComputedStyle(part('daterangepicker-popover'));
    expect(popover.zIndex).toBe('10');
    expect(popover.borderRadius).toBe('10px');
    expect(gapBelow(part('daterangepicker-trigger'), part('daterangepicker-popover'))).toBeCloseTo(6, 0);
    expect(getComputedStyle(part('daterangepicker')).minWidth).toBe('256px');
    expect(getComputedStyle(part('daterangepicker-months')).columnGap).toBe('24px');
    const box = day('2026-03-11').getBoundingClientRect();
    expect(box.width).toBeCloseTo(36, 1);
    expect(box.height).toBeCloseTo(32, 1);
    expect(getComputedStyle(part('sparkline-line')).strokeWidth).toBe('1.5px');
    expect(getComputedStyle(part('sparkline-area')).fillOpacity).toBe('0.15');
    expect(getComputedStyle(part('sparkline-marker')).strokeWidth).toBe('5px');
  });
});

describe('density', () => {
  const density = (factor: number, extra: Record<string, string> = {}) =>
    ({ '--dk-density': String(factor), ...extra }) as CSSProperties;
  const px = (value: string) => parseFloat(value);

  it.each([0.85, 1.15])('scales heights, vertical padding and gaps at %s', async (factor) => {
    await render(
      <div style={density(factor)}>
        <Select />
        <Multi />
      </div>,
    );
    expect(px(styleOf('select-input').minHeight)).toBeCloseTo(36 * factor, 1);
    expect(px(styleOf('multi-control').minHeight)).toBeCloseTo(36 * factor, 1);
    expect(px(styleOf('multi-control').paddingTop)).toBeCloseTo(4 * factor, 1);
    expect(styleOf('multi-control').paddingLeft).toBe('4px');
    expect(px(styleOf('multi-chip-bug').height)).toBeCloseTo(24 * factor, 1);
    expect(px(getComputedStyle(part('multiselect')).rowGap)).toBeCloseTo(6 * factor, 1);
    await openMulti();
    const option = getComputedStyle(part('multiselect-option'));
    expect(px(option.paddingTop)).toBeCloseTo(7 * factor, 1);
    expect(option.paddingLeft).toBe('8px');
    expect(px(option.columnGap)).toBeCloseTo(8 * factor, 1);
  });

  it.each([0.85, 1.15])('scales days and their spacing at %s', async (factor) => {
    await render(
      <div style={density(factor)}>
        <Picker />
      </div>,
    );
    const box = day('2026-03-11').getBoundingClientRect();
    expect(box.width).toBeCloseTo(36 * factor, 1);
    expect(box.height).toBeCloseTo(32 * factor, 1);
    expect(px(getComputedStyle(part('daterangepicker-months')).columnGap)).toBeCloseTo(24 * factor, 1);
    expect(px(getComputedStyle(part('daterangepicker-weekday')).paddingTop)).toBeCloseTo(4 * factor, 1);
    expect(px(getComputedStyle(part('daterangepicker-trigger')).minHeight)).toBeCloseTo(36 * factor, 1);
  });

  it.each([0.85, 1.15])('scales FilterBar chips at %s', async (factor) => {
    await render(
      <div style={density(factor)}>
        <Bar />
      </div>,
    );
    expect(px(getComputedStyle(part('filterbar-chip')).height)).toBeCloseTo(28 * factor, 1);
    expect(px(getComputedStyle(part('filterbar')).columnGap)).toBeCloseTo(6 * factor, 1);
  });

  it.each([0.85, 1.15])('leaves font sizes, borders, radius and icons alone at %s', async (factor) => {
    await render(
      <div style={density(factor)}>
        <Multi />
      </div>,
    );
    const chip = styleOf('multi-chip-bug');
    expect(chip.fontSize).toBe('13px');
    expect(chip.borderRadius).toBe('6px');
    const control = styleOf('multi-control');
    expect(control.borderTopWidth).toBe('1px');
    expect(control.borderRadius).toBe('8px');
    const remove = getComputedStyle(part('multiselect-chip-remove'));
    expect(remove.width).toBe('18px');
    expect(remove.height).toBe('18px');
    await openMulti();
    expect(getComputedStyle(part('multiselect-option'), '::before').width).toBe('16px');
  });

  it('an explicit --dk-control-height wins over the density', async () => {
    await render(
      <div style={density(0.85, { '--dk-control-height': '40px' })}>
        <Multi />
      </div>,
    );
    expect(styleOf('multi-control').minHeight).toBe('40px');
    expect(px(styleOf('multi-chip-bug').height)).toBeCloseTo(40 - 12 * 0.85, 1);
  });

  it('applies only to the subtree it is set on', async () => {
    await render(
      <>
        <div style={density(0.85)}>
          <Select id="compact" />
        </div>
        <Select id="normal" />
      </>,
    );
    expect(px(styleOf('compact-input').minHeight)).toBeCloseTo(30.6, 1);
    expect(styleOf('normal-input').minHeight).toBe('36px');
  });
});
