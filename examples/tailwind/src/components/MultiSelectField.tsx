import { MultiSelect, type MultiSelectProps } from 'react-datakit/multiselect';

const styles = {
  root: 'relative flex flex-col gap-1.5 text-sm [anchor-scope:--multiselect]',
  label: 'font-medium',
  control:
    'flex min-h-9 cursor-text items-center gap-1.5 rounded-lg border border-stone-300 bg-white p-1 shadow-xs [anchor-name:--multiselect] data-expanded:flex-wrap ' +
    'has-[input:focus-visible]:border-teal-700 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-teal-700/40 ' +
    'dark:border-stone-700 dark:bg-stone-900 dark:has-[input:focus-visible]:border-teal-400 dark:has-[input:focus-visible]:outline-teal-400/50',
  chips:
    'flex max-w-(--dk-chips-visible-width) min-w-0 gap-1 overflow-hidden data-expanded:max-w-none data-expanded:flex-wrap data-expanded:overflow-visible',
  chip:
    'inline-flex h-6 flex-none items-center gap-0.5 rounded-md bg-teal-100 pr-0.5 pl-2 text-xs font-medium whitespace-nowrap text-teal-800 ' +
    'focus-visible:outline-2 focus-visible:outline-teal-700 ' +
    'dark:bg-teal-400/15 dark:text-teal-200 dark:focus-visible:outline-teal-400 forced-colors:border',
  chipRemove:
    'grid size-5 cursor-pointer place-items-center rounded hover:bg-teal-700/15 focus-visible:outline-2 focus-visible:outline-teal-700 ' +
    'dark:hover:bg-teal-400/20 dark:focus-visible:outline-teal-400',
  overflow: 'flex-none px-1 text-xs whitespace-nowrap text-stone-600 dark:text-stone-400',
  input:
    'h-6 min-w-12 flex-1 bg-transparent px-1.5 outline-none placeholder:text-stone-500 dark:placeholder:text-stone-400',
  popup:
    'absolute top-full left-0 z-20 my-1.5 w-full rounded-xl border border-stone-200 bg-white p-1 shadow-lg shadow-stone-950/10 ' +
    '[position-anchor:--multiselect] [position-area:bottom_span-right] [position-try-fallbacks:flip-block,span-all] ' +
    'supports-[position-area:bottom]:fixed supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:w-[anchor-size(width)] ' +
    'dark:border-stone-700 dark:bg-stone-900 dark:shadow-black/50',
  list: 'max-h-64 scrollbar-thin rounded-lg outline-none',
  option:
    'group flex cursor-default items-center gap-2 rounded-lg px-2 data-highlighted:bg-stone-100 dark:data-highlighted:bg-stone-800 ' +
    'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]',
  checkbox:
    'grid size-4 flex-none place-items-center rounded border border-stone-500 text-white group-data-selected:border-teal-700 group-data-selected:bg-teal-700 ' +
    'dark:border-stone-400 dark:text-stone-950 dark:group-data-selected:border-teal-400 dark:group-data-selected:bg-teal-400 forced-colors:text-[CanvasText]',
  check: 'invisible size-3 group-data-selected:visible',
  optionText: 'truncate',
  empty: 'px-2 py-1.5 text-stone-500 dark:text-stone-400',
};

type MultiSelectFieldProps<TItem> = Omit<MultiSelectProps<TItem>, 'children' | 'className'> & {
  label: string;
  placeholder: string;
  empty: string;
};

export function MultiSelectField<TItem>({ label, placeholder, empty, ...props }: MultiSelectFieldProps<TItem>) {
  return (
    <MultiSelect {...props} className={styles.root}>
      <MultiSelect.Label className={styles.label}>{label}</MultiSelect.Label>
      <MultiSelect.Control className={styles.control}>
        <MultiSelect.Chips className={styles.chips}>
          {(item: TItem) => (
            <MultiSelect.Chip className={styles.chip}>
              {props.itemToString(item)}
              <MultiSelect.ChipRemove className={styles.chipRemove} />
            </MultiSelect.Chip>
          )}
        </MultiSelect.Chips>
        <MultiSelect.ChipsOverflow className={styles.overflow}>{(count) => `+${count} more`}</MultiSelect.ChipsOverflow>
        <MultiSelect.Input placeholder={placeholder} className={styles.input} />
      </MultiSelect.Control>
      <MultiSelect.Popup className={styles.popup}>
        <MultiSelect.List className={styles.list} optionHeight={32}>
          {(item: TItem) => (
            <MultiSelect.Option item={item} className={styles.option}>
              <span className={styles.checkbox}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.check}
                >
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className={styles.optionText}>{props.itemToString(item)}</span>
            </MultiSelect.Option>
          )}
        </MultiSelect.List>
        <MultiSelect.Empty className={styles.empty}>{empty}</MultiSelect.Empty>
      </MultiSelect.Popup>
    </MultiSelect>
  );
}
