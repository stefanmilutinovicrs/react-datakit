import type { ReactNode } from 'react';
import { DateRangePicker, type DateRangePickerProps } from 'react-datakit/daterangepicker';

const preset =
  'cursor-pointer rounded-lg px-2.5 py-1.5 text-left whitespace-nowrap hover:bg-stone-100 data-selected:bg-teal-50 data-selected:font-medium data-selected:text-teal-800 ' +
  'focus-visible:outline-2 focus-visible:outline-teal-700 dark:hover:bg-stone-800 dark:data-selected:bg-teal-400/15 dark:data-selected:text-teal-200 dark:focus-visible:outline-teal-400 ' +
  'forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:forced-color-adjust-none';
const monthButton =
  'absolute top-3 z-10 grid size-7 cursor-pointer place-items-center rounded-lg text-stone-600 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 ' +
  'focus-visible:outline-2 focus-visible:outline-teal-700 dark:text-stone-300 dark:hover:bg-stone-800 dark:focus-visible:outline-teal-400';

const styles = {
  root: 'relative flex flex-col gap-1.5 text-sm [anchor-scope:--daterange]',
  label: 'font-medium',
  trigger:
    'flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-2.5 text-left shadow-xs [anchor-name:--daterange] ' +
    'focus-visible:border-teal-700 focus-visible:outline-2 focus-visible:outline-teal-700/40 data-[state=open]:border-teal-700 ' +
    'dark:border-stone-700 dark:bg-stone-900 dark:focus-visible:border-teal-400 dark:focus-visible:outline-teal-400/50 dark:data-[state=open]:border-teal-400',
  icon: 'size-4 flex-none text-stone-500 dark:text-stone-400',
  value: 'truncate data-placeholder:text-stone-500 dark:data-placeholder:text-stone-400',
  popover:
    'absolute top-full left-0 z-20 my-1.5 flex max-h-[calc(100dvh-1rem)] w-max max-w-[calc(100vw-1rem)] scrollbar-thin overflow-y-auto overscroll-contain rounded-xl border border-stone-200 bg-white shadow-lg shadow-stone-950/10 ' +
    'max-sm:flex-col dark:border-stone-700 dark:bg-stone-900 dark:shadow-black/50 ' +
    '[position-anchor:--daterange] [position-area:bottom_span-right] [position-try-fallbacks:flip-inline,flip-block,flip-block_flip-inline,bottom_span-all,span-all] ' +
    'supports-[position-area:bottom]:fixed supports-[position-area:bottom]:inset-auto',
  presets:
    'flex flex-none flex-col gap-0.5 border-r border-stone-200 p-2 max-sm:flex-row max-sm:flex-wrap max-sm:border-r-0 max-sm:border-b dark:border-stone-700',
  preset,
  calendar: 'relative',
  prevMonth: `${monthButton} left-3`,
  nextMonth: `${monthButton} right-3`,
  months: 'flex gap-6 p-3 max-sm:flex-col max-sm:items-center',
  monthHeading: 'mb-1 text-center leading-7 font-medium',
  grid: '*:grid *:grid-cols-[repeat(7,2.25rem)] *:pt-0.5',
  weekday: 'py-1 text-center text-xs text-stone-500 dark:text-stone-400',
  day:
    'relative grid h-8 cursor-pointer place-items-center rounded-lg text-[0.8125rem] tabular-nums select-none hover:bg-stone-100 dark:hover:bg-stone-800 ' +
    'data-in-range:rounded-none data-in-range:bg-teal-100 data-in-range:text-teal-900 data-in-range:first:rounded-l-lg data-in-range:last:rounded-r-lg ' +
    'dark:data-in-range:bg-teal-900 dark:data-in-range:text-teal-50 ' +
    'data-range-start:bg-teal-700 data-range-start:font-medium data-range-start:text-white data-range-start:not-data-range-end:rounded-r-none ' +
    'data-range-end:bg-teal-700 data-range-end:font-medium data-range-end:text-white data-range-end:not-data-range-start:rounded-l-none ' +
    'dark:data-range-start:bg-teal-400 dark:data-range-start:text-stone-950 dark:data-range-end:bg-teal-400 dark:data-range-end:text-stone-950 ' +
    'data-today:after:absolute data-today:after:bottom-1 data-today:after:size-1 data-today:after:rounded-full data-today:after:bg-current ' +
    'data-disabled:cursor-not-allowed data-disabled:text-stone-500 dark:data-disabled:text-stone-400 ' +
    'focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400 ' +
    'forced-colors:data-today:after:bg-[CanvasText] forced-colors:data-today:data-range-start:after:bg-[HighlightText] forced-colors:data-today:data-range-end:after:bg-[HighlightText] ' +
    'forced-colors:data-in-range:outline forced-colors:data-in-range:-outline-offset-1 ' +
    'forced-colors:data-range-start:bg-[Highlight] forced-colors:data-range-start:text-[HighlightText] forced-colors:data-range-start:forced-color-adjust-none ' +
    'forced-colors:data-range-end:bg-[Highlight] forced-colors:data-range-end:text-[HighlightText] forced-colors:data-range-end:forced-color-adjust-none',
};

function Icon({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

type DateRangeFieldProps = Omit<DateRangePickerProps, 'children' | 'className'> & {
  label: string;
  placeholder: string;
};

export function DateRangeField({ label, placeholder, ...props }: DateRangeFieldProps) {
  return (
    <DateRangePicker {...props} className={styles.root}>
      <DateRangePicker.Label className={styles.label}>{label}</DateRangePicker.Label>
      <DateRangePicker.Trigger className={styles.trigger}>
        <Icon className={styles.icon}>
          <path d="M16 3v4M8 3v4M4 10.5h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2" />
        </Icon>
        <DateRangePicker.Value placeholder={placeholder} className={styles.value} />
      </DateRangePicker.Trigger>
      <DateRangePicker.Popover className={styles.popover}>
        <DateRangePicker.Presets
          aria-label="Presets"
          className={styles.presets}
          custom={<DateRangePicker.CustomPreset className={styles.preset} />}
        >
          {(item) => <DateRangePicker.Preset preset={item} className={styles.preset} />}
        </DateRangePicker.Presets>
        <div className={styles.calendar}>
          <DateRangePicker.PrevMonth className={styles.prevMonth}>
            <Icon className={styles.icon}>
              <path d="m15 6-6 6 6 6" />
            </Icon>
          </DateRangePicker.PrevMonth>
          <DateRangePicker.NextMonth className={styles.nextMonth}>
            <Icon className={styles.icon}>
              <path d="m9 6 6 6-6 6" />
            </Icon>
          </DateRangePicker.NextMonth>
          <DateRangePicker.Months className={styles.months}>
            {(month) => (
              <DateRangePicker.Month month={month}>
                <DateRangePicker.MonthHeading className={styles.monthHeading} />
                <DateRangePicker.Grid
                  className={styles.grid}
                  weekday={(weekday) => <DateRangePicker.Weekday weekday={weekday} className={styles.weekday} />}
                >
                  {(date) => <DateRangePicker.Day date={date} className={styles.day} />}
                </DateRangePicker.Grid>
              </DateRangePicker.Month>
            )}
          </DateRangePicker.Months>
        </div>
      </DateRangePicker.Popover>
    </DateRangePicker>
  );
}
