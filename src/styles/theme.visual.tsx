import { composeStories } from '@storybook/react-vite';
import type { CSSProperties, ReactNode } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Combobox } from '../combobox';
import * as comboboxStories from '../combobox/Combobox.stories';
import { DateRangePicker } from '../daterangepicker';
import * as dateRangePickerStories from '../daterangepicker/DateRangePicker.stories';
import { FilterBar, dateField, enumField, multiEnumField, numberField, textField } from '../filterbar';
import { MultiSelect } from '../multiselect';
import * as multiSelectStories from '../multiselect/MultiSelect.stories';
import * as sparklineStories from '../sparkline/Sparkline.stories';
import './theme.css';

interface Person {
  id: number;
  name: string;
  email: string;
}

const people: Person[] = ['Ana Petrović', 'Bojan Janković', 'Dana Stanić', 'Elena Kim'].map((name, id) => ({
  id,
  name,
  email: `${name.split(' ')[0]?.toLowerCase() ?? ''}@example.com`,
}));
const tags = ['bug', 'feature', 'frontend', 'design', 'docs'].map((id) => ({ id }));
const week = { start: new Date('2026-11-10T00:00:00Z'), end: new Date('2026-11-16T23:59:59.999Z') };

function Frame({
  theme,
  accent,
  density,
  children,
}: {
  theme: string;
  accent?: string;
  density?: number;
  children: ReactNode;
}) {
  return (
    <div
      data-testid="frame"
      data-dk-theme={theme}
      data-dk-accent={accent}
      style={{
        width: 1160,
        height: 680,
        padding: 20,
        boxSizing: 'border-box',
        colorScheme: theme,
        background: theme === 'dark' ? '#09090b' : '#ffffff',
        color: theme === 'dark' ? '#fafafa' : '#18181b',
        font: '14px system-ui, sans-serif',
        caretColor: 'transparent',
        ...(density === undefined ? {} : ({ '--dk-density': String(density) } as CSSProperties)),
      }}
    >
      {children}
    </div>
  );
}

function Assignee() {
  return (
    <Combobox items={people} defaultValue={people[0]} itemToString={(p) => p?.name ?? ''} itemToKey={(p) => p.id}>
      <Combobox.Label>Assignee</Combobox.Label>
      <Combobox.Control>
        <Combobox.Input placeholder="Search people…" />
      </Combobox.Control>
      <Combobox.Popup>
        <Combobox.List optionHeight={48}>
          {(person: Person) => (
            <Combobox.Option item={person}>
              <span style={{ display: 'grid' }}>
                <span>{person.name}</span>
                <span style={{ color: 'var(--dk-text-muted)', fontSize: 12 }}>{person.email}</span>
              </span>
            </Combobox.Option>
          )}
        </Combobox.List>
        <Combobox.Count>{(count) => `${count} results`}</Combobox.Count>
      </Combobox.Popup>
    </Combobox>
  );
}

function Labels() {
  return (
    <MultiSelect items={tags} defaultValue={tags.slice(0, 2)} itemToString={(t) => t?.id ?? ''} itemToKey={(t) => t.id}>
      <MultiSelect.Label>Labels</MultiSelect.Label>
      <MultiSelect.Control style={{ width: 360 }}>
        <MultiSelect.Chips>
          {(tag: { id: string }) => (
            <MultiSelect.Chip>
              {tag.id}
              <MultiSelect.ChipRemove />
            </MultiSelect.Chip>
          )}
        </MultiSelect.Chips>
        <MultiSelect.Input placeholder="Add labels…" />
      </MultiSelect.Control>
      <MultiSelect.Popup>
        <MultiSelect.List>
          {(tag: { id: string }) => <MultiSelect.Option item={tag}>{tag.id}</MultiSelect.Option>}
        </MultiSelect.List>
      </MultiSelect.Popup>
    </MultiSelect>
  );
}

const team = (person: Person) => (person.id < 2 ? 'Design' : 'Platform');

function GroupedOwner() {
  return (
    <Combobox items={people} itemToString={(p) => p?.name ?? ''} itemToKey={(p) => p.id} groupBy={team}>
      <Combobox.Label>Owner</Combobox.Label>
      <Combobox.Control>
        <Combobox.Input placeholder="Search people…" />
      </Combobox.Control>
      <Combobox.Popup>
        <Combobox.List>
          {(person: Person) => <Combobox.Option item={person}>{person.name}</Combobox.Option>}
        </Combobox.List>
      </Combobox.Popup>
    </Combobox>
  );
}

function GroupedReviewers() {
  return (
    <MultiSelect
      items={people}
      defaultValue={people.slice(2, 3)}
      selectAll
      itemToString={(p) => p?.name ?? ''}
      itemToKey={(p) => p.id}
      groupBy={team}
    >
      <MultiSelect.Label>Reviewers</MultiSelect.Label>
      <MultiSelect.Control style={{ width: 360 }}>
        <MultiSelect.Chips>
          {(person: Person) => (
            <MultiSelect.Chip>
              {person.name}
              <MultiSelect.ChipRemove />
            </MultiSelect.Chip>
          )}
        </MultiSelect.Chips>
        <MultiSelect.Input placeholder="Add reviewers…" />
      </MultiSelect.Control>
      <MultiSelect.Popup>
        <MultiSelect.List>
          {(person: Person) => <MultiSelect.Option item={person}>{person.name}</MultiSelect.Option>}
        </MultiSelect.List>
      </MultiSelect.Popup>
    </MultiSelect>
  );
}

function Period() {
  return (
    <DateRangePicker locale="en-US" timeZone="UTC" defaultValue={week}>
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

const statuses = [
  { id: 'open', name: 'Open' },
  { id: 'in-review', name: 'In review' },
  { id: 'done', name: 'Done' },
];
const areas = [
  { id: 'bug', area: 'Fixes' },
  { id: 'frontend', area: 'Work' },
  { id: 'design', area: 'Work' },
  { id: 'docs', area: 'Work' },
];
const barFields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({
    key: 'status',
    label: 'Status',
    items: statuses,
    itemToKey: (s) => s.id,
    itemToString: (s) => s?.name ?? '',
  }),
  numberField({ key: 'estimate', label: 'Estimate', integer: true, min: 0 }),
  dateField({ key: 'created', label: 'Created', timeZone: 'UTC' }),
  multiEnumField({
    key: 'labels',
    label: 'Labels',
    items: areas,
    itemToKey: (a) => a.id,
    itemToString: (a) => a?.id ?? '',
    groupBy: (a) => a.area,
  }),
];

function Filters() {
  return (
    <FilterBar
      fields={barFields}
      locale="en-US"
      defaultValue={[
        { field: 'status', op: 'isNot', value: 'done' },
        { field: 'title', op: 'contains', value: 'checkout' },
        { field: 'estimate', op: 'between', value: [1, 5] },
        { field: 'created', op: 'between', value: { start: '2026-11-02', end: '2026-11-08' } },
        { field: 'labels', op: 'isAnyOf', value: ['bug', 'frontend'] },
      ]}
    />
  );
}

// Each opens with the keyboard, so no pointer hovers an option.
async function open(name: RegExp | string, keys = '{ArrowDown}') {
  const field = page.getByRole('combobox', { name }).or(page.getByRole('button', { name }));
  (field.element() as HTMLElement).focus();
  await userEvent.keyboard(name instanceof RegExp ? '{Enter}' : keys);
}

const frame = () => page.getByTestId('frame');
const { Themed: ComboboxThemed } = composeStories(comboboxStories);
const { Themed: MultiSelectThemed } = composeStories(multiSelectStories);
const { Themed: DateRangePickerThemed } = composeStories(dateRangePickerStories);
const {
  Variants: SparklineVariants,
  MarkersAndReferenceLine: SparklineMarkers,
  EdgeCases: SparklineEdgeCases,
  Themed: SparklineThemed,
} = composeStories(sparklineStories);

describe('visual', () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-12T12:00:00Z') });
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  describe.each(['light', 'dark'])('%s', (theme) => {
    it('Combobox open', async () => {
      await render(
        <Frame theme={theme}>
          <Assignee />
        </Frame>,
      );
      await open('Assignee', '{ArrowDown}{ArrowDown}');
      await expect.poll(() => document.querySelector('[data-dk-part="combobox-count"]')?.textContent).toBe('4 results');
      await expect(frame()).toMatchScreenshot(`combobox-${theme}`);
    });

    it('MultiSelect open with chips and checked options', async () => {
      await render(
        <Frame theme={theme}>
          <Labels />
        </Frame>,
      );
      await open('Labels', '{ArrowDown}{ArrowDown}{ArrowDown}');
      await expect.element(page.getByRole('listbox')).toBeVisible();
      await expect(frame()).toMatchScreenshot(`multiselect-${theme}`);
    });

    it('Combobox open with groups', async () => {
      await render(
        <Frame theme={theme}>
          <GroupedOwner />
        </Frame>,
      );
      await open('Owner', '{ArrowDown}{ArrowDown}{ArrowDown}');
      await expect.element(page.getByRole('group', { name: 'Platform' })).toBeInTheDocument();
      await expect(frame()).toMatchScreenshot(`combobox-grouped-${theme}`);
    });

    it('MultiSelect open with groups and select all', async () => {
      await render(
        <Frame theme={theme}>
          <GroupedReviewers />
        </Frame>,
      );
      await open('Reviewers', '{ArrowDown}{ArrowDown}');
      await expect.element(page.getByRole('group', { name: 'Platform' })).toBeInTheDocument();
      await expect(frame()).toMatchScreenshot(`multiselect-grouped-${theme}`);
    });

    it.each(['indigo', 'teal', 'violet', 'blue'])('DateRangePicker open with a range and today, %s', async (accent) => {
      await render(
        <Frame theme={theme} accent={accent}>
          <Period />
        </Frame>,
      );
      await open(/^Period/);
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await expect(frame()).toMatchScreenshot(`daterangepicker-${accent}-${theme}`);
    });

    it('FilterBar chips', async () => {
      await render(
        <Frame theme={theme}>
          <Filters />
        </Frame>,
      );
      await expect.element(page.getByRole('toolbar')).toBeVisible();
      await expect(frame()).toMatchScreenshot(`filterbar-chips-${theme}`);
    });

    it.each([
      ['menu', 'Status is not', () => page.getByRole('menu')],
      ['text-editor', 'Title contains checkout', () => page.getByRole('dialog')],
      ['enum-editor', 'Status is not Done', () => page.getByRole('option', { name: 'Open' })],
      ['number-editor', 'Estimate is between 1 – 5', () => page.getByRole('dialog')],
      ['multienum-editor', 'Labels is any of bug, frontend', () => page.getByRole('option', { name: 'docs' })],
      ['date-editor', /^Created is between Nov 2\s*–\s*8, 2026$/, () => page.getByRole('dialog')],
    ] as const)('FilterBar %s open', async (name, segment, popup) => {
      await render(
        <Frame theme={theme}>
          <Filters />
        </Frame>,
      );
      (page.getByRole('button', { name: segment, exact: true }).element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
      await expect.element(popup()).toBeVisible();
      await expect(frame()).toMatchScreenshot(`filterbar-${name}-${theme}`);
    });

    it.each([
      ['variants', SparklineVariants],
      ['markers', SparklineMarkers],
      ['edge-cases', SparklineEdgeCases],
      ['themed', SparklineThemed],
    ] as const)('Sparkline %s story', async (name, Story) => {
      await render(
        <Frame theme={theme}>
          <Story />
        </Frame>,
      );
      await expect.element(page.getByRole('img').first()).toBeInTheDocument();
      await expect(frame()).toMatchScreenshot(`sparkline-${name}-${theme}`);
    });

    it.each([
      ['combobox', ComboboxThemed, 'Assignee (custom)'],
      ['multiselect', MultiSelectThemed, 'Labels (custom)'],
      ['daterangepicker', DateRangePickerThemed, /^Period \(custom\)/],
    ] as const)('Themed %s story, custom one open', async (name, Story, label) => {
      await render(
        <Frame theme={theme}>
          <Story />
        </Frame>,
      );
      await open(label);
      await expect.element(page.getByRole('listbox').or(page.getByRole('dialog'))).toBeVisible();
      await expect(frame()).toMatchScreenshot(`themed-${name}-${theme}`);
    });
  });

  describe('compact', () => {
    it('Combobox open', async () => {
      await render(
        <Frame theme="light" density={0.85}>
          <Assignee />
        </Frame>,
      );
      await open('Assignee', '{ArrowDown}{ArrowDown}');
      await expect.poll(() => document.querySelector('[data-dk-part="combobox-count"]')?.textContent).toBe('4 results');
      await expect(frame()).toMatchScreenshot('combobox-compact-light');
    });

    it('DateRangePicker open with a range and today', async () => {
      await render(
        <Frame theme="light" density={0.85}>
          <Period />
        </Frame>,
      );
      await open(/^Period/);
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await expect(frame()).toMatchScreenshot('daterangepicker-compact-light');
    });
  });
});
