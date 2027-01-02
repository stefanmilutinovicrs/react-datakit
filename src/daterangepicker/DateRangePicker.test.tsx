import { useState, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render, renderHook } from 'vitest-browser-react';
import '../styles/theme.css';
import { addDays, endOfDayInZone, startOfDayInZone, toCalendarDate, type CalendarDate } from '../shared/date';
import { daterangepickerParts } from '../shared';
import { expectNoA11yViolations } from '../test/axe';
import { hydrationErrors } from '../test/hydration';
import { expectNoOptionsOnDom } from '../test/options';
import { dateRangePickerOptionKeys, useDateRangePicker } from './useDateRangePicker';
import { DateRangePicker, type DateRange, type DateRangePickerLabels, type DateRangePickerProps } from './index';

// https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/

const tz = 'Europe/Belgrade';
const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
const range = (start: CalendarDate, end: CalendarDate): DateRange => ({
  start: startOfDayInZone(start, tz),
  end: endOfDayInZone(end, tz),
});
const march = range(d(2026, 3, 10), d(2026, 3, 14));

type TestProps = Omit<DateRangePickerProps, 'children'>;

function Picker(props: TestProps) {
  return (
    <DateRangePicker locale="en-US" timeZone={tz} {...props}>
      <DateRangePicker.Label>Period</DateRangePicker.Label>
      <DateRangePicker.Trigger placeholder="Pick dates" />
      <DateRangePicker.Popover>
        <DateRangePicker.Presets aria-label="Presets" />
        <DateRangePicker.PrevMonth>‹</DateRangePicker.PrevMonth>
        <DateRangePicker.NextMonth>›</DateRangePicker.NextMonth>
        <DateRangePicker.Months />
      </DateRangePicker.Popover>
    </DateRangePicker>
  );
}

const trigger = () => page.getByRole('button', { name: /^Period/ });
const dialog = () => page.getByRole('dialog', { name: 'Period' });
const grids = () => page.getByRole('grid');
const day = (label: string) => page.getByRole('gridcell', { name: label, exact: true });
const presets = () => page.getByRole('group', { name: 'Presets' });
const customPreset = () => page.getByRole('button', { name: 'Custom', exact: true });
const pressed = () =>
  presets()
    .getByRole('button')
    .elements()
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
const presetTexts = () =>
  presets()
    .getByRole('button')
    .elements()
    .map((button) => button.textContent);
const focusedLabel = () => document.activeElement?.getAttribute('aria-label');

async function openWith(props: TestProps = {}) {
  const screen = await render(<Picker {...props} />);
  await userEvent.click(trigger());
  await expect.element(dialog()).toBeVisible();
  return screen;
}

describe('DateRangePicker', () => {
  // On the 1st, 7th and 30th two presets are the same range, and a run over midnight sees two todays.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-18T12:00:00Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('passes no hook option to the DOM', async () => {
    await expectNoOptionsOnDom(async () => {
      await render(
        <DateRangePicker
          data-testid="root"
          id="period"
          defaultValue={march}
          onChange={() => {}}
          defaultOpen={false}
          onOpenChange={() => {}}
          timeZone={tz}
          locale="en-US"
          weekStartsOn={1}
          numberOfMonths={1}
          minDate={new Date('2026-01-01T00:00:00Z')}
          maxDate={new Date('2026-12-31T00:00:00Z')}
          isDateDisabled={() => false}
          maxDays={31}
          presets={[]}
          closeOnSelect={false}
        >
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Trigger />
        </DateRangePicker>,
      );
      return page.getByTestId('root').element();
    }, dateRangePickerOptionKeys);
  });

  describe('ARIA', () => {
    it('trigger is a button that controls a modal dialog', async () => {
      await render(<Picker defaultValue={march} />);
      await expect.element(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
      await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
      await expect.element(trigger()).toHaveAccessibleName(/^Period Mar 10\s–\s14, 2026$/);
      await expect.element(trigger()).not.toHaveAttribute('aria-describedby');

      await userEvent.click(trigger());
      await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
      await expect.element(dialog()).toHaveAttribute('aria-modal', 'true');
      await expect.element(trigger()).toHaveAttribute('aria-controls', dialog().element().id);
    });

    it('shows two month grids labelled by their headings, with full date labels on days', async () => {
      await openWith({ defaultValue: march });
      expect(grids().elements()).toHaveLength(2);
      await expect.element(page.getByRole('grid', { name: 'March 2026' })).toBeVisible();
      await expect.element(page.getByRole('grid', { name: 'April 2026' })).toBeVisible();
      await expect
        .element(page.getByRole('grid', { name: 'March 2026' }))
        .toHaveAttribute('aria-multiselectable', 'true');
      await expect.element(day('Tuesday, March 10, 2026')).toHaveAttribute('aria-selected', 'true');
      await expect.element(day('Saturday, March 14, 2026')).toHaveAttribute('aria-selected', 'true');
      await expect.element(day('Sunday, March 15, 2026')).toHaveAttribute('aria-selected', 'false');
    });

    it('exposes parts and range state as data attributes', async () => {
      await openWith({ defaultValue: march });
      await expect.element(trigger()).toHaveAttribute('data-dk-part', 'daterangepicker-trigger');
      await expect.element(dialog()).toHaveAttribute('data-dk-part', 'daterangepicker-popover');
      await expect.element(day('Tuesday, March 10, 2026')).toHaveAttribute('data-dk-part', 'daterangepicker-day');
      await expect.element(day('Tuesday, March 10, 2026')).toHaveAttribute('data-range-start');
      await expect.element(day('Wednesday, March 11, 2026')).toHaveAttribute('data-in-range');
      await expect.element(day('Saturday, March 14, 2026')).toHaveAttribute('data-range-end');
      await expect.element(day('Tuesday, March 10, 2026')).toHaveAttribute('data-date', '2026-03-10');
    });

    it('marks today with aria-current', async () => {
      await openWith();
      const today = toCalendarDate(new Date(), tz);
      const cell = document.querySelector(
        `[data-date="${today.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}"]`,
      );
      expect(cell?.getAttribute('aria-current')).toBe('date');
      expect(cell?.hasAttribute('data-today')).toBe(true);
    });

    it('has no axe violations when closed', async () => {
      const screen = await render(<Picker defaultValue={march} />);
      await expectNoA11yViolations(screen.container);
    });

    // Firefox crashes when a role+name locator resolves after axe-core has read
    // ariaLabelledByElements in the page. Fixed in Firefox 163; remove this skip once
    // Playwright ships a Firefox 163+ build.
    // https://github.com/microsoft/playwright/issues/43967
    // https://bugzilla.mozilla.org/show_bug.cgi?id=2090055
    it.skipIf(server.browser === 'firefox')('has no axe violations when open', async () => {
      const screen = await openWith({ defaultValue: march });
      await expectNoA11yViolations(screen.container);
    });
  });

  describe('keyboard', () => {
    it('focuses the start of the value when opened, and again from Custom', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: march, onChange });
      expect(focusedLabel()).toBe('Tuesday, March 10, 2026');
      await userEvent.click(customPreset());
      expect(focusedLabel()).toBe('Tuesday, March 10, 2026');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('focuses today when opened without a value, and again from Custom', async () => {
      await openWith();
      const today = toCalendarDate(new Date(), tz);
      const todayKey = `${today.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;
      expect(document.activeElement?.getAttribute('data-date')).toBe(todayKey);
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.click(customPreset());
      expect(document.activeElement?.getAttribute('data-date')).toBe(todayKey);
      await expect.element(dialog()).toBeVisible();
    });

    it('moves by day and week with the arrow keys', async () => {
      await openWith({ defaultValue: march });
      await userEvent.keyboard('{ArrowRight}');
      expect(focusedLabel()).toBe('Wednesday, March 11, 2026');
      await userEvent.keyboard('{ArrowDown}');
      expect(focusedLabel()).toBe('Wednesday, March 18, 2026');
      await userEvent.keyboard('{ArrowLeft}');
      expect(focusedLabel()).toBe('Tuesday, March 17, 2026');
      await userEvent.keyboard('{ArrowUp}');
      expect(focusedLabel()).toBe('Tuesday, March 10, 2026');
    });

    it('Home and End move to the first and last day of the week (locale week start)', async () => {
      await openWith({ defaultValue: march });
      await userEvent.keyboard('{Home}');
      expect(focusedLabel()).toBe('Sunday, March 8, 2026');
      await userEvent.keyboard('{End}');
      expect(focusedLabel()).toBe('Saturday, March 14, 2026');
    });

    it('PageUp/PageDown move by month and Shift+PageUp/PageDown by year', async () => {
      await openWith({ defaultValue: range(d(2026, 1, 31), d(2026, 1, 31)) });
      await userEvent.keyboard('{PageDown}');
      expect(focusedLabel()).toBe('Saturday, February 28, 2026');
      await userEvent.keyboard('{PageUp}');
      expect(focusedLabel()).toBe('Wednesday, January 28, 2026');
      await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
      expect(focusedLabel()).toBe('Thursday, January 28, 2027');
      await expect.element(page.getByRole('grid', { name: 'January 2027' })).toBeVisible();
    });

    it('shifts the visible months when focus leaves them', async () => {
      await openWith({ defaultValue: range(d(2026, 4, 30), d(2026, 4, 30)) });
      await expect.element(page.getByRole('grid', { name: 'April 2026' })).toBeVisible();
      await userEvent.keyboard('{ArrowRight}');
      expect(focusedLabel()).toBe('Friday, May 1, 2026');
      await expect.element(page.getByRole('grid', { name: 'May 2026' })).toBeVisible();
      await expect.element(page.getByRole('grid', { name: 'April 2026' })).toBeVisible();
      await userEvent.keyboard('{PageDown}');
      await expect.element(page.getByRole('grid', { name: 'June 2026' })).toBeVisible();
      await expect.element(page.getByRole('grid', { name: 'April 2026' })).not.toBeInTheDocument();
    });

    it('Enter picks the start, then the end; the value covers whole days in the time zone', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: march, onChange });
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{ArrowDown}{ArrowRight}');
      await expect.element(day('Wednesday, March 11, 2026')).toHaveAttribute('data-in-range');
      await userEvent.keyboard('{Enter}');

      expect(onChange).toHaveBeenCalledTimes(1);
      const value = onChange.mock.calls[0]?.[0] as DateRange;
      expect(value.start.toISOString()).toBe('2026-03-09T23:00:00.000Z');
      expect(value.end.toISOString()).toBe('2026-03-18T22:59:59.999Z');

      await expect.element(dialog()).not.toBeInTheDocument();
      await expect.element(trigger()).toHaveFocus();
      await expect.element(trigger()).toHaveTextContent('Mar 10 – 18, 2026');
    });

    it('Space selects too, and a range picked backwards is ordered', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: march, onChange });
      await userEvent.keyboard(' ');
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft} ');
      const value = onChange.mock.calls[0]?.[0] as DateRange;
      expect(toCalendarDate(value.start, tz)).toEqual(d(2026, 3, 8));
      expect(toCalendarDate(value.end, tz)).toEqual(d(2026, 3, 10));
    });

    it('Escape closes the dialog without changing the value and returns focus', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: march, onChange });
      await userEvent.keyboard('{Enter}{ArrowRight}{Escape}');
      await expect.element(dialog()).not.toBeInTheDocument();
      await expect.element(trigger()).toHaveFocus();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('Tab stays inside the dialog', async () => {
      await openWith({ defaultValue: march });
      const dialogElement = dialog().element();
      for (let i = 0; i < 12; i++) {
        await userEvent.keyboard('{Tab}');
        expect(dialogElement.contains(document.activeElement)).toBe(true);
      }
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(dialogElement.contains(document.activeElement)).toBe(true);
    });

    it('only the focused day is in the tab order', async () => {
      await openWith({ defaultValue: march });
      const tabbable = page
        .getByRole('gridcell')
        .elements()
        .filter((el) => el.getAttribute('tabindex') === '0');
      expect(tabbable).toHaveLength(1);
      expect(tabbable[0]?.getAttribute('aria-label')).toBe('Tuesday, March 10, 2026');
    });
  });

  describe('pointer', () => {
    it('click picks the start, hover previews the range, a second click commits', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: march, onChange });
      await userEvent.click(day('Monday, March 2, 2026'));
      await userEvent.hover(day('Thursday, March 5, 2026'));
      await expect.element(day('Wednesday, March 4, 2026')).toHaveAttribute('data-in-range');
      await expect.element(day('Friday, March 6, 2026')).not.toHaveAttribute('data-in-range');
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.click(day('Thursday, March 5, 2026'));
      const value = onChange.mock.calls[0]?.[0] as DateRange;
      expect(toCalendarDate(value.start, tz)).toEqual(d(2026, 3, 2));
      expect(toCalendarDate(value.end, tz)).toEqual(d(2026, 3, 5));
    });

    it('the month buttons change the visible months', async () => {
      await openWith({ defaultValue: march });
      await userEvent.click(page.getByRole('button', { name: 'Next month' }));
      await expect.element(page.getByRole('grid', { name: 'April 2026' })).toBeVisible();
      await expect.element(page.getByRole('grid', { name: 'May 2026' })).toBeVisible();
      await userEvent.click(page.getByRole('button', { name: 'Previous month' }));
      await userEvent.click(page.getByRole('button', { name: 'Previous month' }));
      await expect.element(page.getByRole('grid', { name: 'February 2026' })).toBeVisible();
    });

    it('announces the visible months when they change', async () => {
      await openWith({ defaultValue: march });
      await userEvent.click(page.getByRole('button', { name: 'Next month' }));
      await expect.poll(() => page.getByRole('status').element().textContent).toMatch(/^April\s–\sMay 2026$/);
    });

    it('announces navigation through one live region, with no aria-live on the headings', async () => {
      const screen = await openWith({ defaultValue: march });
      const liveRegions = () => [
        ...screen.container.querySelectorAll('[aria-live], output, [role="status"], [role="alert"], [role="log"]'),
      ];
      const region = page.getByRole('status').element();
      expect(liveRegions()).toEqual([region]);

      await userEvent.click(page.getByRole('button', { name: 'Next month' }));
      await expect.poll(() => region.textContent).toMatch(/^April\s–\sMay 2026$/);
      await userEvent.click(page.getByRole('button', { name: 'Previous month' }));
      await expect.poll(() => region.textContent).toMatch(/^March\s–\sApril 2026$/);
      (document.querySelector('[data-date="2026-03-10"]') as HTMLElement).focus();
      await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
      await expect.poll(() => region.textContent).toMatch(/2027$/);

      expect(liveRegions()).toEqual([region]);
      const headings = page.getByRole('heading').elements();
      expect(headings).toHaveLength(2);
      for (const heading of headings) {
        expect(heading.hasAttribute('aria-live')).toBe(false);
        expect(heading.closest('[aria-live], [role="status"]')).toBeNull();
      }
    });

    it('announces the visible months in the locale of the component', async () => {
      await openWith({ defaultValue: march, locale: 'sr-Latn-RS', numberOfMonths: 1 });
      await userEvent.click(page.getByRole('button', { name: 'Next month' }));
      const expected = new Intl.DateTimeFormat('sr-Latn-RS', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(Date.UTC(2026, 3, 1));
      await expect.element(page.getByRole('status')).toHaveTextContent(expected);
    });

    it('names the month buttons from labels', async () => {
      expectTypeOf<keyof DateRangePickerLabels>().toEqualTypeOf<'previousMonth' | 'nextMonth'>();
      await openWith({ defaultValue: march, labels: { previousMonth: 'Prethodni mesec', nextMonth: 'Sledeći mesec' } });
      await expect.element(page.getByRole('button', { name: 'Prethodni mesec' })).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Sledeći mesec' })).toBeVisible();
    });

    it('a click outside closes the dialog', async () => {
      await render(
        <>
          <Picker defaultValue={march} />
          <button type="button">Outside</button>
        </>,
      );
      await userEvent.click(trigger());
      await expect.element(dialog()).toBeVisible();
      await userEvent.click(page.getByRole('button', { name: 'Outside' }));
      await expect.element(dialog()).not.toBeInTheDocument();
    });
  });

  describe('time zones', () => {
    it('a single day on the DST change covers 23 hours', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: range(d(2026, 3, 29), d(2026, 3, 29)), onChange });
      await userEvent.keyboard('{Enter}{Enter}');
      const value = onChange.mock.calls[0]?.[0] as DateRange;
      expect(value.start.toISOString()).toBe('2026-03-28T23:00:00.000Z');
      expect(value.end.toISOString()).toBe('2026-03-29T21:59:59.999Z');
    });

    it('shows the value in the calendar of the given time zone', async () => {
      // 2026-03-10T23:30Z is still March 10 in New York, but March 11 in Belgrade.
      const value = { start: new Date('2026-03-10T23:30:00Z'), end: new Date('2026-03-12T23:30:00Z') };
      await render(<Picker value={value} timeZone="America/New_York" />);
      await expect.element(trigger()).toHaveTextContent('Mar 10 – 12, 2026');
    });
  });

  describe('a day the time zone skipped', () => {
    const apia = { timeZone: 'Pacific/Apia', minDate: new Date('2011-12-01T12:00:00Z') };
    const open = (onChange: (value: DateRange | null) => void) =>
      openWith({ ...apia, maxDate: new Date('2011-12-31T00:00:00Z'), onChange });

    it('is not committed on its own, and the end can still be picked', async () => {
      const onChange = vi.fn<(value: DateRange | null) => void>();
      await open(onChange);
      await userEvent.click(day('Friday, December 30, 2011'));
      await userEvent.click(day('Friday, December 30, 2011'));
      expect(onChange).not.toHaveBeenCalled();
      await userEvent.click(day('Thursday, December 29, 2011'));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({
        start: new Date('2011-12-29T10:00:00.000Z'),
        end: new Date('2011-12-30T09:59:59.999Z'),
      });
    });
  });

  describe('constraints', () => {
    it('minDate and maxDate disable days outside them and keep focus inside', async () => {
      const onChange = vi.fn();
      await openWith({
        defaultValue: march,
        minDate: startOfDayInZone(d(2026, 3, 9), tz),
        maxDate: startOfDayInZone(d(2026, 3, 20), tz),
        onChange,
      });
      await expect.element(day('Sunday, March 8, 2026')).toHaveAttribute('aria-disabled', 'true');
      await expect.element(day('Saturday, March 21, 2026')).toHaveAttribute('data-disabled');
      await userEvent.keyboard('{ArrowUp}');
      expect(focusedLabel()).toBe('Monday, March 9, 2026');
      await userEvent.keyboard('{PageDown}');
      expect(focusedLabel()).toBe('Friday, March 20, 2026');

      // A disabled day ignores clicks (force: Playwright refuses to click aria-disabled elements).
      await userEvent.click(day('Sunday, March 8, 2026'), { force: true });
      await userEvent.click(day('Monday, March 9, 2026'));
      await userEvent.click(day('Tuesday, March 10, 2026'));
      expect(toCalendarDate((onChange.mock.calls[0]?.[0] as DateRange).start, tz)).toEqual(d(2026, 3, 9));
    });

    it('isDateDisabled disables single days', async () => {
      const onChange = vi.fn();
      await openWith({ defaultValue: march, isDateDisabled: (date) => date.day === 12, onChange });
      await expect.element(day('Thursday, March 12, 2026')).toHaveAttribute('aria-disabled', 'true');
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}');
      expect(focusedLabel()).toBe('Thursday, March 12, 2026');
      await userEvent.keyboard('{Enter}');
      expect(onChange).not.toHaveBeenCalled();
      await expect.element(dialog()).toBeVisible();
    });

    it('maxDays limits the length of the range once a start is picked', async () => {
      await openWith({ defaultValue: march, maxDays: 7 });
      await userEvent.keyboard('{Enter}');
      await expect.element(day('Monday, March 16, 2026')).not.toHaveAttribute('data-disabled');
      await expect.element(day('Tuesday, March 17, 2026')).toHaveAttribute('aria-disabled', 'true');
      await expect.element(day('Wednesday, March 4, 2026')).not.toHaveAttribute('data-disabled');
      await expect.element(day('Tuesday, March 3, 2026')).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('presets', () => {
    it('applies a preset relative to today in the time zone and closes', async () => {
      const onChange = vi.fn();
      await openWith({ onChange });
      await userEvent.click(page.getByRole('button', { name: 'Last 7 days' }));
      const today = toCalendarDate(new Date(), tz);
      const value = onChange.mock.calls[0]?.[0] as DateRange;
      expect(toCalendarDate(value.start, tz)).toEqual(addDays(today, -6));
      expect(toCalendarDate(value.end, tz)).toEqual(today);
      await expect.element(dialog()).not.toBeInTheDocument();
    });

    it('marks the preset that matches the value', async () => {
      const today = toCalendarDate(new Date(), tz);
      await openWith({ defaultValue: range(today, today) });
      await expect.element(page.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true');
      await expect.element(page.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute('aria-pressed', 'false');
      await expect.element(customPreset()).toHaveAttribute('aria-pressed', 'false');
      await expect.element(customPreset()).not.toHaveAttribute('data-selected');
      await expect.element(presets()).not.toHaveAttribute('data-custom');
      expect(pressed()).toEqual(['Today']);
    });

    it('marks the matching preset when the same range is picked in the calendar', async () => {
      await openWith({ closeOnSelect: false });
      await userEvent.keyboard('{Enter}{Enter}');
      expect(pressed()).toEqual(['Today']);
      await expect.element(presets()).not.toHaveAttribute('data-custom');
    });

    it('marks every preset that matches the value', async () => {
      vi.setSystemTime(new Date('2026-04-01T12:00:00Z'));
      await openWith({ defaultValue: range(d(2026, 4, 1), d(2026, 4, 1)) });
      expect(pressed()).toEqual(['Today', 'This month']);
      await expect.element(presets()).not.toHaveAttribute('data-custom');
    });

    it('presses Custom when the value matches no preset', async () => {
      await openWith({ defaultValue: march });
      expect(pressed()).toEqual(['Custom']);
      await expect.element(customPreset()).toHaveAttribute('data-selected');
      await expect.element(presets()).toHaveAttribute('data-custom');
    });

    it('presses nothing when the value is empty', async () => {
      await openWith();
      expect(pressed()).toEqual([]);
      await expect.element(customPreset()).toHaveAttribute('aria-pressed', 'false');
      await expect.element(presets()).not.toHaveAttribute('data-custom');
    });

    it('takes a custom list of presets', async () => {
      const onChange = vi.fn();
      await openWith({
        onChange,
        presets: [{ label: 'Next 3 days', range: ({ today, addDays }) => ({ start: today, end: addDays(today, 2) }) }],
      });
      expect(
        presets()
          .getByRole('button')
          .elements()
          .map((button) => button.textContent),
      ).toEqual(['Next 3 days', 'Custom']);
      await userEvent.click(page.getByRole('button', { name: 'Next 3 days' }));
      const today = toCalendarDate(new Date(), tz);
      expect(toCalendarDate((onChange.mock.calls[0]?.[0] as DateRange).end, tz)).toEqual(addDays(today, 2));
    });

    it('disables a preset that breaks the constraints', async () => {
      await openWith({ maxDays: 5 });
      await expect.element(page.getByRole('button', { name: 'Last 7 days' })).toBeDisabled();
      await expect.element(page.getByRole('button', { name: 'Today' })).toBeEnabled();
    });

    describe('and the allowed range', () => {
      // Fixed days, so the limits don't depend on when the test runs.
      const week = { label: 'Week', range: () => ({ start: d(2026, 3, 9), end: d(2026, 3, 15) }) };
      const limit = (date: CalendarDate) => startOfDayInZone(date, tz);
      const button = () => page.getByRole('button', { name: 'Week' });

      it.each([
        ['ends before minDate', { minDate: limit(d(2026, 3, 16)) }],
        ['starts after maxDate', { maxDate: limit(d(2026, 3, 8)) }],
      ])('disables a preset that %s', async (_, limits) => {
        await openWith({ presets: [week], ...limits });
        await expect.element(button()).toBeDisabled();
        await expect.element(button()).toHaveAttribute('data-disabled');
      });

      it.each([
        ['minDate', { minDate: limit(d(2026, 3, 12)) }, range(d(2026, 3, 12), d(2026, 3, 15))],
        ['maxDate', { maxDate: limit(d(2026, 3, 12)) }, range(d(2026, 3, 9), d(2026, 3, 12))],
        ['the last day', { minDate: limit(d(2026, 3, 15)) }, range(d(2026, 3, 15), d(2026, 3, 15))],
        ['the first day', { maxDate: limit(d(2026, 3, 9)) }, range(d(2026, 3, 9), d(2026, 3, 9))],
      ])('cuts a preset that overlaps it at %s', async (_, limits, expected) => {
        const onChange = vi.fn();
        await openWith({ presets: [week], onChange, ...limits });
        await userEvent.click(button());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(expected);
      });
    });

    it('keeps Custom last with custom children', async () => {
      await render(
        <DateRangePicker locale="en-US" timeZone={tz} defaultValue={march} defaultOpen>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Popover>
            <DateRangePicker.Presets aria-label="Presets">
              {(preset) => <DateRangePicker.Preset preset={preset}>{`${preset.label}!`}</DateRangePicker.Preset>}
            </DateRangePicker.Presets>
            <DateRangePicker.Months />
          </DateRangePicker.Popover>
        </DateRangePicker>,
      );
      expect(presetTexts()).toEqual([
        'Today!',
        'Last 7 days!',
        'Last 30 days!',
        'This month!',
        'Last month!',
        'Custom',
      ]);
    });

    it('custom={null} renders no Custom', async () => {
      await render(
        <DateRangePicker locale="en-US" timeZone={tz} defaultValue={march} defaultOpen>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Popover>
            <DateRangePicker.Presets aria-label="Presets" custom={null} />
            <DateRangePicker.Months />
          </DateRangePicker.Popover>
        </DateRangePicker>,
      );
      expect(presetTexts()).toEqual(['Today', 'Last 7 days', 'Last 30 days', 'This month', 'Last month']);
      await expect.element(presets()).toHaveAttribute('data-custom');
      await expect.element(presets()).not.toHaveAttribute('custom');
    });

    it('custom takes a node, rendered last; CustomPreset is a full part', async () => {
      const ref = { current: null as HTMLButtonElement | null };
      await render(
        <DateRangePicker locale="en-US" timeZone={tz} defaultValue={march} defaultOpen>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Popover>
            <DateRangePicker.Presets
              aria-label="Presets"
              className={({ custom }) => (custom ? 'is-custom' : '')}
              custom={
                <DateRangePicker.CustomPreset
                  ref={ref}
                  className={({ selected }) => (selected ? 'is-selected' : '')}
                  style={{ color: 'rgb(1, 2, 3)' }}
                  data-testid="custom"
                  render={(props) => <button {...props} data-rendered="" />}
                >
                  Own range
                </DateRangePicker.CustomPreset>
              }
            />
            <DateRangePicker.Months />
          </DateRangePicker.Popover>
        </DateRangePicker>,
      );
      expect(presetTexts().at(-1)).toBe('Own range');
      expect(presetTexts()).toHaveLength(6);
      await expect.element(presets()).toHaveClass('is-custom');
      const custom = page.getByRole('button', { name: 'Own range' });
      expect(ref.current).toBe(custom.element());
      await expect.element(custom).toHaveClass('is-selected');
      await expect.element(custom).toHaveStyle({ color: 'rgb(1, 2, 3)' });
      await expect.element(custom).toHaveAttribute('data-testid', 'custom');
      await expect.element(custom).toHaveAttribute('data-rendered');
      await expect.element(custom).toHaveAttribute('data-dk-part', 'daterangepicker-custom-preset');
    });
  });

  describe('state', () => {
    it('works controlled', async () => {
      function Controlled() {
        const [value, setValue] = useState<DateRange | null>(march);
        return (
          <>
            <Picker value={value} onChange={setValue} />
            <output>{value ? toCalendarDate(value.end, tz).day : 'none'}</output>
            <button type="button" onClick={() => setValue(null)}>
              Reset
            </button>
          </>
        );
      }
      await render(<Controlled />);
      await userEvent.click(trigger());
      await userEvent.keyboard('{Enter}{ArrowRight}{Enter}');
      await expect.element(page.getByRole('status').filter({ hasText: /^\d+$/ })).toHaveTextContent('11');
      await userEvent.click(page.getByRole('button', { name: 'Reset' }));
      await expect.element(trigger()).toHaveTextContent('Pick dates');
    });

    it('open state can be controlled', async () => {
      const onOpenChange = vi.fn();
      const screen = await render(<Picker open={false} onOpenChange={onOpenChange} />);
      await userEvent.click(trigger());
      expect(onOpenChange).toHaveBeenCalledWith(true);
      await expect.element(dialog()).not.toBeInTheDocument();
      await screen.rerender(<Picker open onOpenChange={onOpenChange} />);
      await expect.element(dialog()).toBeVisible();
    });

    it('shows one month with numberOfMonths={1}', async () => {
      await openWith({ defaultValue: march, numberOfMonths: 1 });
      expect(grids().elements()).toHaveLength(1);
    });

    it('starts the week on the locale first day, or on weekStartsOn', async () => {
      const screen = await render(<Picker defaultValue={march} locale="sr-Latn-RS" />);
      await userEvent.click(trigger());
      const header = () => page.getByRole('columnheader').first().element().getAttribute('aria-label');
      expect(header()).toBe('ponedeljak');
      await screen.rerender(<Picker defaultValue={march} weekStartsOn={3} />);
      expect(header()).toBe('Wednesday');
    });
  });

  describe('layout (default theme)', () => {
    const isInside = (inner: DOMRect, outer: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>) =>
      inner.left >= outer.left - 0.5 &&
      inner.top >= outer.top - 0.5 &&
      inner.right <= outer.right + 0.5 &&
      inner.bottom <= outer.bottom + 0.5;

    it.each([
      [1024, 'left'],
      [1024, 'right'],
      [375, 'left'],
      [375, 'right'],
    ] as const)(
      'at %i px with the trigger at the %s edge, both months and the next-month button are inside the popover, and the popover is inside the viewport',
      async (width, edge) => {
        const initial = { width: window.innerWidth, height: window.innerHeight };
        await page.viewport(width, 900);
        try {
          await render(
            <div style={{ display: 'flex', justifyContent: edge === 'left' ? 'flex-start' : 'flex-end' }}>
              <Picker defaultValue={march} />
            </div>,
          );
          await userEvent.click(trigger());
          await expect.element(dialog()).toBeVisible();

          const popover = dialog().element().getBoundingClientRect();
          const months = [...document.querySelectorAll('[data-dk-part="daterangepicker-month"]')];
          const next = document.querySelector('[data-dk-part="daterangepicker-next-month"]');
          const viewport = { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: Infinity };

          expect(months).toHaveLength(2);
          expect(months.map((month) => isInside(month.getBoundingClientRect(), popover))).toEqual([true, true]);
          expect(next && isInside(next.getBoundingClientRect(), popover)).toBe(true);
          expect(isInside(popover, viewport)).toBe(true);
        } finally {
          await page.viewport(initial.width, initial.height);
        }
      },
    );

    it.each(['top', 'bottom'] as const)(
      'at 375 × 667 with the trigger near the %s of the page, every day, preset and month button can be reached',
      async (edge) => {
        const initial = { width: window.innerWidth, height: window.innerHeight };
        await page.viewport(375, 667);
        try {
          await render(
            <div style={{ paddingTop: edge === 'top' ? 16 : 1200, paddingBottom: 16 }}>
              <Picker defaultValue={march} />
            </div>,
          );
          trigger().element().scrollIntoView({ block: 'end' });
          await userEvent.click(trigger());
          await expect.element(dialog()).toBeVisible();

          const popover = dialog().element();
          const viewport = { left: 0, top: 0, right: window.innerWidth, bottom: document.documentElement.clientHeight };
          const visible = (element: Element) => {
            const rect = element.getBoundingClientRect();
            return isInside(rect, viewport) && isInside(rect, popover.getBoundingClientRect());
          };
          const focusedVisible = () => document.activeElement !== null && visible(document.activeElement);

          expect(isInside(popover.getBoundingClientRect(), viewport)).toBe(true);

          expect(focusedLabel()).toBe('Tuesday, March 10, 2026');
          for (let i = 0; i < 9; i++) await userEvent.keyboard('{ArrowLeft}');
          const reached: (string | null | undefined)[] = [];
          const hidden: (string | null | undefined)[] = [];
          for (let i = 0; i < 61; i++) {
            if (i > 0) await userEvent.keyboard('{ArrowRight}');
            reached.push(focusedLabel());
            if (!focusedVisible()) hidden.push(focusedLabel());
          }
          expect(reached[0]).toBe('Sunday, March 1, 2026');
          expect(reached.at(-1)).toBe('Thursday, April 30, 2026');
          expect(hidden).toEqual([]);

          const controls = [
            ...popover.querySelectorAll<HTMLElement>(
              '[data-dk-part="daterangepicker-preset"], [data-dk-part="daterangepicker-custom-preset"], [data-dk-part="daterangepicker-prev-month"], [data-dk-part="daterangepicker-next-month"]',
            ),
          ];
          expect(controls.length).toBeGreaterThan(2);
          const tabbed = new Set<Element>();
          const hiddenControls: (string | null)[] = [];
          for (let i = 0; i < controls.length; i++) {
            await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
            const focused = document.activeElement;
            if (focused === null) continue;
            tabbed.add(focused);
            if (!visible(focused)) hiddenControls.push(focused.textContent);
          }
          expect(controls.filter((control) => !tabbed.has(control)).map((control) => control.textContent)).toEqual([]);
          expect(hiddenControls).toEqual([]);
        } finally {
          window.scrollTo(0, 0);
          await page.viewport(initial.width, initial.height);
        }
      },
    );
  });

  describe('parts', () => {
    it('takes every data-dk-part from daterangepickerParts; rows and blank cells have only a role', async () => {
      const screen = await openWith({ defaultValue: march });
      const names = new Set<string>(Object.values(daterangepickerParts));
      const used = [...screen.container.querySelectorAll('[data-dk-part]')].map((el) =>
        el.getAttribute('data-dk-part'),
      );
      expect(used.filter((name) => name === null || !names.has(name))).toEqual([]);

      const rows = [...screen.container.querySelectorAll('[role="row"]')];
      const blanks = [...screen.container.querySelectorAll('[role="gridcell"]:not([data-date])')];
      expect(rows.length).toBeGreaterThan(0);
      expect(blanks.length).toBeGreaterThan(0);
      for (const element of [...rows, ...blanks]) expect(element.getAttributeNames()).toEqual(['role']);
      for (const row of rows) expect(getComputedStyle(row).gridTemplateColumns.split(' ')).toHaveLength(7);
    });

    it('Weekday is a full part with a default in Grid', async () => {
      await openWith({ defaultValue: march, numberOfMonths: 1 });
      const headers = page.getByRole('columnheader');
      expect(headers.elements().map((header) => header.textContent)).toEqual([
        'Sun',
        'Mon',
        'Tue',
        'Wed',
        'Thu',
        'Fri',
        'Sat',
      ]);
      await expect.element(headers.first()).toHaveAttribute('aria-label', 'Sunday');
      await expect.element(headers.first()).toHaveAttribute('data-dk-part', 'daterangepicker-weekday');
    });

    it('Grid renders weekdays with the weekday function', async () => {
      const ref = { current: null as HTMLDivElement | null };
      await render(
        <DateRangePicker locale="en-US" timeZone={tz} defaultValue={march} numberOfMonths={1} defaultOpen>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Popover>
            <DateRangePicker.Months>
              {(month) => (
                <DateRangePicker.Month month={month}>
                  <DateRangePicker.MonthHeading />
                  <DateRangePicker.Grid
                    weekday={(weekday) => (
                      <DateRangePicker.Weekday
                        weekday={weekday}
                        ref={weekday.long === 'Sunday' ? ref : undefined}
                        className={(state) => `is-${state.weekday.long}`}
                        style={{ color: 'rgb(1, 2, 3)' }}
                        data-testid={weekday.long}
                        render={(props) => <span {...props} />}
                      >
                        {weekday.long.slice(0, 1)}
                      </DateRangePicker.Weekday>
                    )}
                  />
                </DateRangePicker.Month>
              )}
            </DateRangePicker.Months>
          </DateRangePicker.Popover>
        </DateRangePicker>,
      );
      const sunday = page.getByRole('columnheader', { name: 'Sunday' });
      expect(ref.current).toBe(sunday.element());
      expect(sunday.element().tagName).toBe('SPAN');
      await expect.element(sunday).toHaveTextContent('S');
      await expect.element(sunday).toHaveClass('is-Sunday');
      await expect.element(sunday).toHaveStyle({ color: 'rgb(1, 2, 3)' });
      await expect.element(sunday).toHaveAttribute('data-testid', 'Sunday');
      expect(grids().getByRole('columnheader').elements()).toHaveLength(7);
    });

    it('the hook has a getter for Months and Weekday', async () => {
      const { result } = await renderHook(() => useDateRangePicker({ locale: 'en-US', timeZone: tz }));
      expect(result.current.getMonthsProps()).toEqual({ 'data-dk-part': 'daterangepicker-months' });
      expect(result.current.getWeekdayProps({ short: 'Sun', long: 'Sunday' })).toEqual({
        role: 'columnheader',
        'aria-label': 'Sunday',
        'data-dk-part': 'daterangepicker-weekday',
        children: 'Sun',
      });
    });

    it('accept className as a function of state, render and ref', async () => {
      const ref = { current: null as HTMLButtonElement | null };
      await render(
        <DateRangePicker locale="en-US" timeZone={tz} defaultValue={march}>
          <DateRangePicker.Label>Period</DateRangePicker.Label>
          <DateRangePicker.Trigger ref={ref} className={({ open }) => (open ? 'is-open' : 'is-closed')}>
            {({ formattedValue }) => `Range: ${formattedValue ?? '—'}`}
          </DateRangePicker.Trigger>
          <DateRangePicker.Popover>
            <DateRangePicker.Months>
              {(month) => (
                <DateRangePicker.Month month={month}>
                  <DateRangePicker.MonthHeading render={(props) => <h3 {...props} />} />
                  <DateRangePicker.Grid>
                    {(date) => (
                      <DateRangePicker.Day date={date} className={(s) => (s.rangeStart ? 'start' : undefined)}>
                        {(s) => (s.selected ? `[${date.day}]` : date.day)}
                      </DateRangePicker.Day>
                    )}
                  </DateRangePicker.Grid>
                </DateRangePicker.Month>
              )}
            </DateRangePicker.Months>
          </DateRangePicker.Popover>
        </DateRangePicker>,
      );
      expect(ref.current).toBeInstanceOf(HTMLButtonElement);
      await expect.element(trigger()).toHaveClass('is-closed');
      await expect.element(trigger()).toHaveTextContent('Range: Mar 10 – 14, 2026');
      await userEvent.click(trigger());
      await expect.element(trigger()).toHaveClass('is-open');
      await expect.element(page.getByRole('heading', { level: 3, name: 'March 2026' })).toBeVisible();
      await expect.element(day('Tuesday, March 10, 2026')).toHaveClass('start');
      await expect.element(day('Tuesday, March 10, 2026')).toHaveTextContent('[10]');
    });
  });

  describe('Value', () => {
    const value = () => document.querySelector('[data-dk-part="daterangepicker-value"]');

    function WithTrigger({
      trigger: triggerContent,
      label = true,
      ...props
    }: TestProps & {
      trigger: ReactNode;
      label?: boolean;
    }) {
      return (
        <DateRangePicker locale="en-US" timeZone={tz} {...props}>
          {label && <DateRangePicker.Label>Period</DateRangePicker.Label>}
          <DateRangePicker.Trigger>{triggerContent}</DateRangePicker.Trigger>
        </DateRangePicker>
      );
    }

    const icon = (
      <svg aria-hidden="true" data-testid="icon" width="12" height="12">
        <title>Calendar</title>
      </svg>
    );

    it('is the default content of Trigger, with data-placeholder while empty', async () => {
      const screen = await render(<Picker value={null} />);
      expect(value()?.tagName).toBe('SPAN');
      expect(value()).toHaveTextContent('Pick dates');
      expect(value()).toHaveAttribute('data-placeholder', '');

      await screen.rerender(<Picker value={march} />);
      await expect.element(trigger()).toHaveAccessibleName(/^Period Mar 10\s–\s14, 2026$/);
      expect(value()).toHaveTextContent('Mar 10 – 14, 2026');
      expect(value()).not.toHaveAttribute('data-placeholder');
    });

    it('accepts className as a function of state, render, ref and children as a function', async () => {
      const ref = { current: null as HTMLSpanElement | null };
      await render(
        <WithTrigger
          defaultValue={march}
          trigger={
            <DateRangePicker.Value
              ref={ref}
              className={({ value }) => (value ? 'has-value' : 'empty')}
              render={(props) => <span {...props} data-custom="" />}
            >
              {({ formattedValue }) => `From ${formattedValue}`}
            </DateRangePicker.Value>
          }
        />,
      );
      expect(ref.current).toBeInstanceOf(HTMLSpanElement);
      expect(ref.current).toHaveClass('has-value');
      expect(ref.current).toHaveAttribute('data-custom', '');
      expect(ref.current).toHaveAttribute('data-dk-part', 'daterangepicker-value');
      expect(ref.current).toHaveTextContent('From Mar 10 – 14, 2026');
      await expect.element(trigger()).toHaveAccessibleName(/^Period From Mar 10\s–\s14, 2026$/);
    });

    it('takes a placeholder and children', async () => {
      await render(
        <WithTrigger
          trigger={
            <>
              <DateRangePicker.Value placeholder="Any time" />
              <DateRangePicker.Value>Fixed</DateRangePicker.Value>
            </>
          }
          label={false}
        />,
      );
      await expect.element(page.getByText('Any time')).toHaveAttribute('data-placeholder', '');
      await expect.element(page.getByText('Fixed')).toHaveAttribute('data-dk-part', 'daterangepicker-value');
    });

    it('leaves an icon next to Value out of the button name', async () => {
      const screen = await render(
        <WithTrigger
          defaultValue={march}
          trigger={
            <>
              <DateRangePicker.Value />
              {icon}
            </>
          }
        />,
      );
      await expect.element(trigger()).toHaveAccessibleName(/^Period Mar 10\s–\s14, 2026$/);
      expect(trigger().element().querySelector('[data-testid="icon"]')).not.toBeNull();
      await expectNoA11yViolations(screen.container);
    });

    it('without a Value, the name is the label plus the button content', async () => {
      const screen = await render(
        <WithTrigger
          defaultValue={march}
          trigger={
            <>
              {icon}
              <span>Last week</span>
            </>
          }
        />,
      );
      await expect.element(trigger()).toHaveAccessibleName('Period Last week');
      expect(screen.container.querySelector('[data-dk-part="daterangepicker-value"]')).toBeNull();
      await expectNoA11yViolations(screen.container);
    });

    it('keeps function children of Trigger in the name without a wrapper', async () => {
      await render(
        <DateRangePicker locale="en-US" timeZone={tz} defaultValue={march}>
          <DateRangePicker.Label>Range</DateRangePicker.Label>
          <DateRangePicker.Trigger>{({ formattedValue }) => `Dates: ${formattedValue}`}</DateRangePicker.Trigger>
        </DateRangePicker>,
      );
      const button = page.getByRole('button', { name: /^Range/ });
      await expect.element(button).toHaveAccessibleName(/^Range Dates: Mar 10\s–\s14, 2026$/);
      expect(button.element().querySelector('[data-dk-part]')).toBeNull();
    });

    it('without a Label, the name comes from the content', async () => {
      const screen = await render(
        <WithTrigger
          label={false}
          trigger={
            <>
              <DateRangePicker.Value placeholder="Pick dates" />
              {icon}
            </>
          }
        />,
      );
      await expect.element(page.getByRole('button')).toHaveAccessibleName('Pick dates');
      await expect.element(page.getByRole('button')).not.toHaveAttribute('aria-labelledby');
      await expectNoA11yViolations(screen.container);
    });

    it('switches the trigger name to the Value while one is mounted', async () => {
      function Toggle() {
        const [show, setShow] = useState(true);
        return (
          <>
            <WithTrigger
              defaultValue={march}
              trigger={
                <>
                  {show && <DateRangePicker.Value />}
                  <span>Edit</span>
                </>
              }
            />
            <button type="button" onClick={() => setShow(false)}>
              Hide value
            </button>
          </>
        );
      }
      await render(<Toggle />);
      await expect.element(trigger()).toHaveAccessibleName(/^Period Mar 10\s–\s14, 2026$/);
      await userEvent.click(page.getByRole('button', { name: 'Hide value' }));
      await expect.element(trigger()).toHaveAccessibleName('Period Edit');
    });

    it('the hook keeps getTriggerValueProps and has registerValue', async () => {
      const { result } = await renderHook(() => useDateRangePicker({ locale: 'en-US', timeZone: tz, id: 'p' }));
      expect(result.current.getTriggerValueProps()).toEqual({
        id: 'p-value',
        'data-dk-part': 'daterangepicker-value',
        'data-placeholder': '',
      });
      expectTypeOf(result.current.registerValue).toEqualTypeOf<() => () => void>();
    });
  });

  describe('SSR', () => {
    it.each([
      ['closed', {}],
      ['open', { defaultOpen: true }],
    ])('hydrates server-rendered markup without warnings (%s)', async (_, props: TestProps) => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const tree = <Picker defaultValue={march} {...props} />;

      const container = document.createElement('div');
      container.innerHTML = renderToString(tree);
      document.body.append(container);
      const root = hydrateRoot(container, tree, { onRecoverableError: (error) => console.error(error) });

      await expect.element(trigger()).toHaveTextContent('Mar 10 – 14, 2026');
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(hydrationErrors(errors)).toEqual([]);

      root.unmount();
      container.remove();
      errors.mockRestore();
    });

    // Passes trivially where the browser's ICU puts plain spaces; plainSpaces.test.ts covers the replacement.
    it('formats the value and the visible months with plain spaces only', async () => {
      const { result } = await renderHook(() =>
        useDateRangePicker({ defaultValue: march, locale: 'en-US', timeZone: tz, numberOfMonths: 2 }),
      );
      expect(result.current.formattedValue).not.toMatch(/[\u00a0\u2009\u202f]/);
      expect(result.current.visibleMonthsLabel).not.toMatch(/[\u00a0\u2009\u202f]/);
    });
  });
});
