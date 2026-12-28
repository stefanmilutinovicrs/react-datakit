import { createRowFilter, type RowFilterOptions } from '../match';
import type { AnyFilterField, Filter, UntypedFilter } from '../schema';

// The parts of TanStack Table that this needs are described here instead of imported, so the package doesn't
// depend on it and one build fits versions 8 and 9.

/** A filter function for every filtered column of a table; it is shared by all of them. */
export interface TableFilterFn {
  (row: { getValue: (columnId: string) => unknown }, columnId: string, test: (cell: unknown) => boolean): boolean;
  /** The table calls it once per column and run, and passes the result to the filter function. */
  resolveFilterValue: (filters: readonly UntypedFilter[]) => (cell: unknown) => boolean;
}

export type TableFiltersOptions<TFields extends readonly AnyFilterField[]> = {
  fields: TFields;
  /** Column id by field key. Default: the field's key. */
  columnIds?: { readonly [TKey in TFields[number]['key']]?: string } | undefined;
} & Omit<RowFilterOptions<TFields>, 'fields' | 'accessors'>;

export interface TableFilters<TFields extends readonly AnyFilterField[]> {
  filterFn: TableFilterFn;
  /**
   * The table's `columnFilters` state for the filters, one entry per column. The same `filters` array always gives
   * the same result, so it needs no `useMemo`; a new array makes the table filter again and go to the first page.
   */
  toColumnFilters: (filters: readonly Filter<TFields>[]) => { id: string; value: unknown }[];
}

/**
 * Applies the filters of the filter bar to the rows of a table, with the rules of `createRowFilter`. Every field
 * needs a column whose id is the field's key; the table ignores the filters of a field without one.
 *
 * @experimental
 */
export function createTableFilters<const TFields extends readonly AnyFilterField[]>(
  options: TableFiltersOptions<TFields>,
): TableFilters<TFields> {
  const columnIds = options.columnIds as Readonly<Record<string, string | undefined>> | undefined;
  // The column has already read the cell from the row, so the "row" is the cell.
  const accessors = Object.fromEntries(options.fields.map(({ key }) => [key, (cell: unknown) => cell]));
  const rowFilterOptions = { ...options, accessors } as RowFilterOptions<readonly AnyFilterField[]>;
  const filterFn: TableFilterFn = (row, columnId, test) => test(row.getValue(columnId));
  filterFn.resolveFilterValue = createRowFilter(rowFilterOptions) as TableFilterFn['resolveFilterValue'];

  const results = new WeakMap<readonly UntypedFilter[], { id: string; value: UntypedFilter[] }[]>();
  return {
    filterFn,
    toColumnFilters: (filters) => {
      let result = results.get(filters);
      if (!result) {
        // One entry per column: with two of the same id, the table applies only the last one.
        const byColumn = new Map<string, UntypedFilter[]>();
        for (const filter of filters as readonly UntypedFilter[]) {
          const id = columnIds?.[filter.field] ?? filter.field;
          byColumn.set(id, [...(byColumn.get(id) ?? []), filter]);
        }
        result = Array.from(byColumn, ([id, value]) => ({ id, value }));
        results.set(filters, result);
      }
      return result;
    },
  };
}
