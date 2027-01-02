import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import {
  comboboxBaseOptionKeys,
  defaultComboboxLabels,
  useComboboxCore,
  type ComboboxBaseOptions,
  type ComboboxCore,
  type ComboboxLabels,
} from '../shared/combobox/useComboboxCore';
import {
  activeElementOf,
  announcementText,
  getElementByIdFrom,
  isDev,
  isEventInside,
  multiselectParts,
  optionKeys,
  useControllableState,
  useIsomorphicLayoutEffect,
  type DataAttributes,
} from '../shared';

export interface UseMultiSelectOptions<TItem> extends ComboboxBaseOptions<TItem> {
  value?: readonly TItem[] | undefined;
  defaultValue?: readonly TItem[] | undefined;
  onChange?: ((value: readonly NoInfer<TItem>[]) => void) | undefined;
  /** Most values that can be selected. Unselected options are disabled once it is reached. */
  max?: number | undefined;
  /** Adds a "Select all" row that selects (or deselects) every option matching the query. */
  selectAll?: boolean | undefined;
  /** Adds a "Create" row when no option matches the typed text exactly; return the new item or a promise of it. A rejected promise adds nothing. */
  onCreate?: ((query: string) => TItem | Promise<TItem>) | undefined;
  /** Texts for screen readers; English by default. */
  labels?: Partial<MultiSelectLabels> | undefined;
}

export interface MultiSelectLabels extends ComboboxLabels {
  /** Name of the list of chips. */
  selected: string;
  /** Name of a chip's remove button. */
  remove: (item: string) => string;
  /** Announced when a chip is removed. */
  removed: (item: string) => string;
}

export const defaultMultiSelectLabels: MultiSelectLabels = {
  ...defaultComboboxLabels,
  selected: 'Selected',
  remove: (item) => `Remove ${item}`,
  removed: (item) => `${item} removed`,
};

export const multiSelectOptionKeys = optionKeys<UseMultiSelectOptions<unknown>>()([
  ...comboboxBaseOptionKeys,
  'value',
  'defaultValue',
  'onChange',
  'max',
  'selectAll',
  'onCreate',
]);

export interface UseMultiSelectReturn<TItem> extends ComboboxCore<TItem> {
  selectedItems: readonly TItem[];
  isAtMax: boolean;
  toggleItem: (item: TItem) => void;
  removeItem: (item: TItem) => void;
  clear: () => void;
  /** Index of the first chip that does not fit, or -1 when all fit. Set by the Chips part. */
  overflowIndex: number;
  setOverflowIndex: (index: number) => void;
  overflowCount: number;
  /** Focus is somewhere in the component, so every chip is shown and chips wrap. */
  expanded: boolean;
  focusChip: (index: number) => void;
  focusInput: () => void;

  getChipsProps: () => HTMLAttributes<HTMLDivElement> & DataAttributes;
  getChipsOverflowProps: () => HTMLAttributes<HTMLDivElement> & DataAttributes;
  getChipProps: (item: TItem, index: number) => HTMLAttributes<HTMLDivElement> & DataAttributes;
  getChipRemoveProps: (item: TItem, index: number) => ButtonHTMLAttributes<HTMLButtonElement> & DataAttributes;
}

const EMPTY: readonly never[] = [];

type FocusTarget = { type: 'chip'; index: number } | { type: 'input' };

/**
 * Headless multi-select on the combobox core, where picking an option toggles it and keeps the list open.
 *
 * @experimental
 */
export function useMultiSelect<TItem>(options: UseMultiSelectOptions<TItem>): UseMultiSelectReturn<TItem> {
  const { itemToKey, itemToString, max, onCreate } = options;
  const [selectedItems, setSelectedItems] = useControllableState<readonly TItem[]>({
    value: options.value,
    defaultValue: options.defaultValue ?? EMPTY,
    onChange: options.onChange,
  });
  const labels = { ...defaultMultiSelectLabels, ...options.labels };
  const [overflowIndex, setOverflowIndex] = useState(-1);
  const [expanded, setExpanded] = useState(false);
  const [announcement, setAnnouncement] = useState<{ text: string; count: number; during: string } | null>(null);
  const press = useRef<'inside' | 'outside' | null>(null);
  const pendingFocus = useRef<FocusTarget | null>(null);

  const selectedKeys = useMemo(() => new Set(selectedItems.map(itemToKey)), [selectedItems, itemToKey]);
  const isAtMax = max !== undefined && selectedItems.length >= max;
  const isSelected = useCallback((item: TItem) => selectedKeys.has(itemToKey(item)), [selectedKeys, itemToKey]);
  const isDisabled = useCallback((item: TItem) => isAtMax && !isSelected(item), [isAtMax, isSelected]);

  const add = (toAdd: readonly TItem[]) => {
    setSelectedItems((prev) => {
      const keys = new Set(prev.map(itemToKey));
      const next = [...prev];
      for (const item of toAdd) {
        if (max !== undefined && next.length >= max) break;
        if (!keys.has(itemToKey(item))) {
          keys.add(itemToKey(item));
          next.push(item);
        }
      }
      return next.length === prev.length ? prev : next;
    });
  };

  const remove = (toRemove: readonly TItem[]) => {
    const keys = new Set(toRemove.map(itemToKey));
    setSelectedItems((prev) => prev.filter((item) => !keys.has(itemToKey(item))));
  };

  const toggleItem = (item: TItem) => {
    if (isSelected(item)) remove([item]);
    else add([item]);
  };

  const allSelected = (items: readonly TItem[]) => items.length > 0 && items.every(isSelected);

  const visibleCount = !expanded && overflowIndex >= 0 ? overflowIndex : selectedItems.length;

  const core = useComboboxCore<TItem>(options, {
    part: 'multiselect',
    multiple: true,
    isSelected,
    isDisabled,
    displayValue: '',
    selectAll: options.selectAll ?? false,
    creatable: onCreate !== undefined,
    createDisabled: isAtMax,
    allSelected,
    activate: (row, items) => {
      if (row.type === 'option') toggleItem(row.item);
      else if (row.type === 'select-all') {
        if (allSelected(items)) remove(items);
        else add(items);
      } else if (row.type === 'create' && onCreate) {
        const created = onCreate(row.query);
        if (created instanceof Promise)
          void created.then(
            (item) => {
              add([item]);
            },
            (error: unknown) => {
              if (isDev()) console.error('react-datakit: onCreate rejected', error);
            },
          );
        else add([created]);
      }
    },
    selectOnTab: false,
    clearOnEscape: Boolean,
    onLeave: () => {},
    onInputKeyDown: (event, query) => {
      const input = event.currentTarget;
      const caretAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
      if (event.key === 'Backspace' && !query && selectedItems.length > 0) {
        event.preventDefault();
        const last = selectedItems[selectedItems.length - 1];
        if (last !== undefined) {
          remove([last]);
          announceRemoved(last);
        }
        return true;
      }
      if (event.key === 'ArrowLeft' && caretAtStart && visibleCount > 0) {
        event.preventDefault();
        focusChip(visibleCount - 1);
        return true;
      }
      return false;
    },
  });

  const { ids, inputRef, close, rootRef, statusMessage } = core;

  // Once the result count takes the live region back, an old removal must not return when the count does.
  if (announcement && announcement.during !== statusMessage) setAnnouncement(null);

  const announceRemoved = (item: TItem) => {
    setAnnouncement((prev) => ({
      text: labels.removed(itemToString(item)),
      count: (prev?.count ?? 0) + 1,
      during: statusMessage,
    }));
  };

  // Collapsing moves the page, and between mousedown and mouseup that takes the pressed element away
  // from the pointer, so the click is lost. Focus already leaves on mousedown, also for touch and pen,
  // so a press collapses the chips on mouseup, when the browser has picked the click's target. A press
  // on a part that takes no focus moves it to the body without leaving the component.
  useEffect(() => {
    if (!expanded) return;
    const onMouseDown = (event: MouseEvent) => {
      press.current = isEventInside(event, rootRef.current) ? 'inside' : 'outside';
    };
    // A native drag ends with dragend instead of mouseup.
    const onRelease = () => {
      const root = rootRef.current;
      if (press.current === 'outside' && !root?.contains(activeElementOf(root))) setExpanded(false);
      press.current = null;
    };
    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('mouseup', onRelease, true);
    document.addEventListener('dragend', onRelease, true);
    return () => {
      press.current = null;
      document.removeEventListener('mousedown', onMouseDown, true);
      document.removeEventListener('mouseup', onRelease, true);
      document.removeEventListener('dragend', onRelease, true);
    };
  }, [expanded, rootRef]);
  const chipId = useCallback((index: number) => `${ids.root}-chip-${index}`, [ids.root]);

  const focusChip = (index: number) => {
    getElementByIdFrom(rootRef.current, chipId(index))?.focus();
  };
  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, [inputRef]);

  // Focus that has to wait for the next render (after a chip is removed).
  useIsomorphicLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target.type === 'input') inputRef.current?.focus();
    else getElementByIdFrom(rootRef.current, chipId(target.index))?.focus();
  });

  const removeChip = (index: number) => {
    const item = selectedItems[index];
    if (item === undefined) return;
    remove([item]);
    announceRemoved(item);
    const remaining = selectedItems.length - 1;
    if (index > 0) pendingFocus.current = { type: 'chip', index: index - 1 };
    else if (remaining > 0) pendingFocus.current = { type: 'chip', index: 0 };
    else pendingFocus.current = { type: 'input' };
  };

  const onChipKeyDown = (index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        if (index > 0) focusChip(index - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (index + 1 < visibleCount) focusChip(index + 1);
        else focusInput();
        break;
      case 'Home':
        event.preventDefault();
        focusChip(0);
        break;
      case 'End':
      case 'Escape':
        event.preventDefault();
        focusInput();
        break;
      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        removeChip(index);
        break;
    }
  };

  const overflowCount = !expanded && overflowIndex >= 0 ? Math.max(0, selectedItems.length - overflowIndex) : 0;
  const rootProps = core.getRootProps();

  return {
    ...core,
    // The result count takes the live region back once the results change.
    statusMessage:
      announcement?.during === statusMessage ? announcementText(announcement.text, announcement.count) : statusMessage,
    getRootProps: () => ({
      ...rootProps,
      onFocus: () => {
        press.current = null;
        setExpanded(true);
      },
      onBlur: (event: FocusEvent<HTMLDivElement>) => {
        rootProps.onBlur?.(event);
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        if (!press.current) setExpanded(false);
      },
    }),
    selectedItems,
    isAtMax,
    toggleItem,
    removeItem: (item) => {
      remove([item]);
    },
    clear: () => {
      setSelectedItems(EMPTY);
    },
    overflowIndex,
    setOverflowIndex,
    overflowCount,
    expanded,
    focusChip,
    focusInput,

    getControlProps: () => ({ ...core.getControlProps(), 'data-expanded': expanded ? '' : undefined }),
    getChipsProps: () => ({
      role: selectedItems.length > 0 ? 'list' : undefined,
      'aria-label': selectedItems.length > 0 ? labels.selected : undefined,
      'data-dk-part': multiselectParts.chips,
      'data-expanded': expanded ? '' : undefined,
    }),
    // The chips themselves stay in the accessibility tree, so the count would be read twice.
    getChipsOverflowProps: () => ({ 'aria-hidden': true, 'data-dk-part': multiselectParts.chipsOverflow }),
    getChipProps: (item, index) => {
      const overflowing = !expanded && overflowIndex >= 0 && index >= overflowIndex;
      return {
        id: chipId(index),
        role: 'listitem',
        tabIndex: -1,
        onKeyDown: onChipKeyDown(index),
        onFocus: close,
        'data-dk-part': multiselectParts.chip,
        'data-overflow': overflowing ? '' : undefined,
        'data-key': String(itemToKey(item)),
      };
    },
    getChipRemoveProps: (item, index) => ({
      type: 'button',
      tabIndex: -1,
      'aria-label': labels.remove(itemToString(item)),
      // Focus on mousedown would expand the chips, which resets the scroll of the clipped row and
      // can move this button away before mouseup, so the click would be lost. The click moves
      // focus to the input instead.
      onMouseDown: (event) => {
        event.preventDefault();
      },
      onClick: () => {
        removeChip(index);
        pendingFocus.current = { type: 'input' };
      },
      'data-dk-part': multiselectParts.chipRemove,
    }),
  };
}
