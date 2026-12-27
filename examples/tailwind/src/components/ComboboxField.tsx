import type { ReactNode } from 'react';
import { Combobox, type ComboboxProps } from 'react-datakit/combobox';

const styles = {
  root: 'relative flex flex-col gap-1.5 text-sm [anchor-scope:--combobox]',
  label: 'font-medium',
  control:
    'flex h-9 cursor-text items-center gap-2 rounded-lg border border-stone-300 bg-white px-2.5 shadow-xs [anchor-name:--combobox] ' +
    'has-[input:focus-visible]:border-teal-700 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-teal-700/40 ' +
    'dark:border-stone-700 dark:bg-stone-900 dark:has-[input:focus-visible]:border-teal-400 dark:has-[input:focus-visible]:outline-teal-400/50',
  input: 'min-w-0 flex-1 bg-transparent outline-none placeholder:text-stone-500 dark:placeholder:text-stone-400',
  icon: 'pointer-events-none size-4 flex-none text-stone-500 dark:text-stone-400',
  popup:
    'absolute top-full left-0 z-20 my-1.5 w-full rounded-xl border border-stone-200 bg-white p-1 shadow-lg shadow-stone-950/10 ' +
    '[position-anchor:--combobox] [position-area:bottom_span-right] [position-try-fallbacks:flip-block,span-all] ' +
    'supports-[position-area:bottom]:fixed supports-[position-area:bottom]:inset-auto supports-[position-area:bottom]:w-[anchor-size(width)] ' +
    'dark:border-stone-700 dark:bg-stone-900 dark:shadow-black/50',
  list: 'max-h-64 scrollbar-thin rounded-lg outline-none',
  option:
    'group flex cursor-default items-center gap-2 rounded-lg px-2 data-highlighted:bg-stone-100 data-selected:font-medium ' +
    'dark:data-highlighted:bg-stone-800 ' +
    'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]',
  optionText: 'truncate',
  check: 'invisible ml-auto size-4 flex-none text-teal-700 group-data-selected:visible dark:text-teal-400',
  empty: 'px-2 py-1.5 text-stone-500 dark:text-stone-400',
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

type ComboboxFieldProps<TItem> = Omit<ComboboxProps<TItem>, 'children' | 'className'> & {
  label: string;
  placeholder: string;
  empty: string;
};

export function ComboboxField<TItem>({ label, placeholder, empty, ...props }: ComboboxFieldProps<TItem>) {
  return (
    <Combobox {...props} className={styles.root}>
      <Combobox.Label className={styles.label}>{label}</Combobox.Label>
      <Combobox.Control className={styles.control}>
        <Combobox.Input placeholder={placeholder} className={styles.input} />
        <Icon className={styles.icon}>
          <path d="m8 9 4-4 4 4M8 15l4 4 4-4" />
        </Icon>
      </Combobox.Control>
      <Combobox.Popup className={styles.popup}>
        <Combobox.List className={styles.list} optionHeight={32}>
          {(item: TItem) => (
            <Combobox.Option item={item} className={styles.option}>
              <span className={styles.optionText}>{props.itemToString(item)}</span>
              <Icon className={styles.check}>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </Icon>
            </Combobox.Option>
          )}
        </Combobox.List>
        <Combobox.Empty className={styles.empty}>{empty}</Combobox.Empty>
      </Combobox.Popup>
    </Combobox>
  );
}
