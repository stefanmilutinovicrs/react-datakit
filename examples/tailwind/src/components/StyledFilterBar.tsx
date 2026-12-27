import { Combobox } from 'react-datakit/combobox';
import { FilterBar, type AnyFilterField, type FilterBarProps } from 'react-datakit/filterbar';

const popup =
  'absolute top-full left-0 z-20 my-1.5 max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] scrollbar-thin overflow-y-auto overscroll-contain ' +
  'rounded-xl border border-stone-200 bg-white text-sm shadow-lg shadow-stone-950/10 dark:border-stone-700 dark:bg-stone-900 dark:shadow-black/50 ' +
  'supports-[position-area:bottom]:fixed supports-[position-area:bottom]:inset-auto ' +
  '[position-area:bottom_span-right] [position-try-fallbacks:flip-inline,flip-block,flip-block_flip-inline,bottom_span-all,span-all]';
const segment =
  'cursor-pointer border-l border-stone-200 hover:bg-stone-100 data-[state=open]:bg-stone-100 ' +
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 ' +
  'dark:border-stone-700 dark:hover:bg-stone-800 dark:data-[state=open]:bg-stone-800 dark:focus-visible:outline-teal-400';

const styles = {
  root: 'relative flex flex-wrap items-center gap-1.5 [anchor-scope:--filterbar-chip,--filterbar-add]',
  chips: 'contents',
  chip:
    'inline-flex h-7 max-w-full items-stretch overflow-hidden rounded-lg border border-stone-300 bg-white text-xs whitespace-nowrap shadow-xs ' +
    'data-draft:border-dashed data-open:[anchor-name:--filterbar-chip] dark:border-stone-700 dark:bg-stone-900',
  field: 'flex items-center px-2 font-medium',
  operator: `${segment} px-2 text-stone-600 dark:text-stone-400`,
  value: `${segment} max-w-56 truncate px-2 data-placeholder:text-stone-500 dark:data-placeholder:text-stone-400`,
  remove: `${segment} px-1.5 text-stone-600 dark:text-stone-400`,
  clear:
    'h-7 cursor-pointer rounded-lg px-2 text-xs text-stone-600 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-teal-700 ' +
    'dark:text-stone-400 dark:hover:text-stone-100 dark:focus-visible:outline-teal-400',
  menu: `${popup} min-w-40 p-1 [position-anchor:--filterbar-chip]`,
  operatorOption:
    'flex h-8 cursor-default items-center rounded-lg px-2 whitespace-nowrap outline-none hover:bg-stone-100 focus:bg-stone-100 ' +
    'data-checked:font-medium data-checked:text-teal-800 dark:hover:bg-stone-800 dark:focus:bg-stone-800 dark:data-checked:text-teal-300 ' +
    'forced-colors:focus:outline-2 forced-colors:focus:-outline-offset-2',
  // The built-in editors render their own parts, so these reach them from the Editor.
  editor:
    `${popup} grid w-64 gap-2 p-2 [position-anchor:--filterbar-chip] data-[arity=range]:grid-cols-[1fr_auto_1fr] data-[arity=range]:items-center ` +
    '**:data-[dk-part=combobox]:grid **:data-[dk-part=combobox]:gap-2 **:data-[dk-part=multiselect]:grid **:data-[dk-part=multiselect]:gap-2 ' +
    '**:data-[dk-part$=-input]:h-8 **:data-[dk-part$=-input]:w-full **:data-[dk-part$=-input]:min-w-0 **:data-[dk-part$=-input]:rounded-lg ' +
    '**:data-[dk-part$=-input]:border **:data-[dk-part$=-input]:border-stone-300 **:data-[dk-part$=-input]:px-2.5 ' +
    '**:data-[dk-part$=-input]:focus-visible:border-teal-700 **:data-[dk-part$=-input]:focus-visible:outline-2 **:data-[dk-part$=-input]:focus-visible:outline-teal-700/40 ' +
    'dark:**:data-[dk-part$=-input]:border-stone-700 dark:**:data-[dk-part$=-input]:focus-visible:border-teal-400 dark:**:data-[dk-part$=-input]:focus-visible:outline-teal-400/50 ' +
    '**:data-[dk-part$=-list]:max-h-56 **:data-[dk-part$=-list]:scrollbar-thin **:data-[dk-part$=-list]:outline-none ' +
    '**:data-[dk-part$=-option]:flex **:data-[dk-part$=-option]:cursor-default **:data-[dk-part$=-option]:items-center **:data-[dk-part$=-option]:rounded-lg **:data-[dk-part$=-option]:px-2 ' +
    '**:data-[dk-part$=-option]:data-highlighted:bg-stone-100 dark:**:data-[dk-part$=-option]:data-highlighted:bg-stone-800 ' +
    'forced-colors:**:data-[dk-part$=-option]:data-highlighted:outline-2 forced-colors:**:data-[dk-part$=-option]:data-highlighted:-outline-offset-2 ' +
    '**:data-[dk-part$=-option]:data-selected:font-medium **:data-[dk-part$=-option]:data-selected:after:mr-1 **:data-[dk-part$=-option]:data-selected:after:ml-auto ' +
    '**:data-[dk-part$=-option]:data-selected:after:h-2.5 **:data-[dk-part$=-option]:data-selected:after:w-1.5 **:data-[dk-part$=-option]:data-selected:after:-translate-y-px ' +
    '**:data-[dk-part$=-option]:data-selected:after:rotate-45 **:data-[dk-part$=-option]:data-selected:after:border-r-2 **:data-[dk-part$=-option]:data-selected:after:border-b-2 ' +
    '**:data-[dk-part$=-option]:data-selected:after:border-teal-700 dark:**:data-[dk-part$=-option]:data-selected:after:border-teal-400 ' +
    '**:data-[dk-part$=-empty]:px-2 **:data-[dk-part$=-empty]:py-1.5 **:data-[dk-part$=-empty]:text-stone-500 dark:**:data-[dk-part$=-empty]:text-stone-400 ' +
    '**:data-[dk-part=filterbar-editor-error]:col-span-full **:data-[dk-part=filterbar-editor-error]:text-xs **:data-[dk-part=filterbar-editor-error]:text-rose-700 ' +
    'dark:**:data-[dk-part=filterbar-editor-error]:text-rose-300 ' +
    '**:data-[dk-part=filterbar-editor-apply]:col-span-full **:data-[dk-part=filterbar-editor-apply]:h-8 **:data-[dk-part=filterbar-editor-apply]:cursor-pointer ' +
    '**:data-[dk-part=filterbar-editor-apply]:justify-self-end **:data-[dk-part=filterbar-editor-apply]:rounded-lg **:data-[dk-part=filterbar-editor-apply]:bg-teal-700 ' +
    '**:data-[dk-part=filterbar-editor-apply]:px-3 **:data-[dk-part=filterbar-editor-apply]:font-medium **:data-[dk-part=filterbar-editor-apply]:text-white ' +
    '**:data-[dk-part=filterbar-editor-apply]:hover:bg-teal-800 **:data-[dk-part=filterbar-editor-apply]:focus-visible:outline-2 ' +
    '**:data-[dk-part=filterbar-editor-apply]:focus-visible:outline-offset-2 **:data-[dk-part=filterbar-editor-apply]:focus-visible:outline-teal-700 ' +
    'dark:**:data-[dk-part=filterbar-editor-apply]:bg-teal-400 dark:**:data-[dk-part=filterbar-editor-apply]:text-stone-950 ' +
    'dark:**:data-[dk-part=filterbar-editor-apply]:hover:bg-teal-300 dark:**:data-[dk-part=filterbar-editor-apply]:focus-visible:outline-teal-400 ' +
    'forced-colors:**:data-[dk-part=filterbar-editor-apply]:border',
  add: 'min-w-40 flex-1 *:relative',
  addControl:
    'flex h-7 max-w-52 cursor-text items-center rounded-lg border border-dashed border-stone-300 px-2 text-xs [anchor-name:--filterbar-add] ' +
    'has-[input:focus-visible]:border-solid has-[input:focus-visible]:border-teal-700 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-teal-700/40 ' +
    'dark:border-stone-700 dark:has-[input:focus-visible]:border-teal-400 dark:has-[input:focus-visible]:outline-teal-400/50',
  addInput: 'min-w-0 flex-1 bg-transparent outline-none placeholder:text-stone-600 dark:placeholder:text-stone-400',
  addPopup: `${popup} w-52 p-1 [position-anchor:--filterbar-add]`,
  addList: 'max-h-64 scrollbar-thin rounded-lg outline-none',
  addOption:
    'flex cursor-default items-center rounded-lg px-2 data-highlighted:bg-stone-100 dark:data-highlighted:bg-stone-800 ' +
    'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2',
  addEmpty: 'px-2 py-1.5 text-stone-500 dark:text-stone-400',
};

type StyledFilterBarProps<TFields extends readonly AnyFilterField[]> = Omit<
  FilterBarProps<TFields>,
  'children' | 'className'
>;

export function StyledFilterBar<const TFields extends readonly AnyFilterField[]>(props: StyledFilterBarProps<TFields>) {
  return (
    <FilterBar {...props} className={styles.root}>
      <FilterBar.Chips className={styles.chips}>
        {() => (
          <FilterBar.Chip className={styles.chip}>
            <FilterBar.Field className={styles.field} />
            <FilterBar.Operator className={styles.operator} />
            <FilterBar.Value className={styles.value} />
            <FilterBar.Remove className={styles.remove} />
          </FilterBar.Chip>
        )}
      </FilterBar.Chips>
      <FilterBar.OperatorMenu className={styles.menu}>
        {(operator) => <FilterBar.OperatorOption operator={operator} className={styles.operatorOption} />}
      </FilterBar.OperatorMenu>
      <FilterBar.Editor className={styles.editor} />
      <FilterBar.Clear className={styles.clear} />
      <FilterBar.Add className={styles.add}>
        <Combobox.Control className={styles.addControl}>
          <Combobox.Input placeholder="Add filter…" className={styles.addInput} />
        </Combobox.Control>
        <Combobox.Popup className={styles.addPopup}>
          <Combobox.List className={styles.addList} optionHeight={32}>
            {(field: AnyFilterField) => (
              <Combobox.Option item={field} className={styles.addOption}>
                {field.label}
              </Combobox.Option>
            )}
          </Combobox.List>
          <Combobox.Empty className={styles.addEmpty}>No matching fields</Combobox.Empty>
        </Combobox.Popup>
      </FilterBar.Add>
    </FilterBar>
  );
}
