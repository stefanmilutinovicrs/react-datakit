import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  rowPaginationFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { getCoreRowModel, getFilteredRowModel, getPaginationRowModel, useReactTable } from 'react-table-8';
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from 'vitest-browser-react';
import {
  dateField,
  enumField,
  multiEnumField,
  numberField,
  textField,
  textOperators,
  type AnyFilterField,
  type Filter,
} from '../schema';
import { wrongValues } from '../../test/wrongValues';
import { createTableFilters, type TableFilterFn } from './index';

interface Row {
  id: string;
  name: string | null;
  mrr: number | null;
  status: string | null;
  tags: string[];
  since: Date | number | string | null;
}

const rows: Row[] = [
  // March 1 in Belgrade, still February 28 in UTC.
  { id: 'a', name: 'Northwind', mrr: 10, status: 'active', tags: ['x', 'y'], since: new Date('2026-02-28T23:30:00Z') },
  { id: 'b', name: 'Harbor', mrr: 20, status: 'trial', tags: ['y'], since: '2026-03-01' },
  { id: 'c', name: null, mrr: null, status: null, tags: [], since: null },
  { id: 'd', name: 'Northern Labs', mrr: 30, status: 'active', tags: ['x'], since: Date.UTC(2026, 2, 5) },
];

const keys = { itemToKey: (key: string) => key, itemToString: (key: string | null) => key ?? '' };
const fields = [
  textField({ key: 'name', label: 'Name' }),
  numberField({ key: 'mrr', label: 'MRR' }),
  enumField({ key: 'status', label: 'Status', items: ['active', 'trial'], ...keys }),
  multiEnumField({ key: 'tags', label: 'Tags', items: ['x', 'y'], ...keys }),
  dateField({ key: 'since', label: 'Since', timeZone: 'Europe/Belgrade' }),
];
type RowFilter = Filter<typeof fields>;

interface TestTable {
  ids: string[];
  visible: string[];
  page: number;
  pages: number;
  setPage: (page: number) => void;
}
interface TableOptions {
  filterFn: TableFilterFn;
  data?: Row[];
  columns?: (keyof Row)[];
  /** Column id by row key. Default: the key. */
  ids?: Partial<Record<keyof Row, string>>;
  hidden?: string[];
}
type UseTestTable = (columnFilters: { id: string; value: unknown }[]) => TestTable;

const allColumns: (keyof Row)[] = ['name', 'mrr', 'status', 'tags', 'since'];
const hide = (ids: string[] = []) => Object.fromEntries(ids.map((id) => [id, false]));
const pagination = { pageIndex: 0, pageSize: 4 };

function createV9({ filterFn, data = rows, columns = allColumns, ids = {}, hidden }: TableOptions): UseTestTable {
  const features = tableFeatures({
    columnFilteringFeature,
    columnVisibilityFeature,
    rowPaginationFeature,
    filteredRowModel: createFilteredRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    filterFns: { filterBar: filterFn },
  });
  const options = {
    features,
    data,
    columns: columns.map((key) => ({ id: ids[key] ?? key, accessorFn: (row: Row) => row[key] })),
    initialState: { columnVisibility: hide(hidden), pagination },
  };
  return function useV9(columnFilters) {
    const table = useTable({ ...options, defaultColumn: { filterFn: 'filterBar' }, state: { columnFilters } });
    return {
      ids: table.getRowModel().rows.map((row) => row.original.id),
      visible: table.getVisibleLeafColumns().map((column) => column.id),
      page: table.state.pagination.pageIndex,
      pages: table.getPageCount(),
      setPage: table.setPageIndex,
    };
  };
}

function createV8({ filterFn, data = rows, columns = allColumns, ids = {}, hidden }: TableOptions): UseTestTable {
  const options = {
    data,
    columns: columns.map((key) => ({ id: ids[key] ?? key, accessorFn: (row: Row) => row[key] })),
    initialState: { columnVisibility: hide(hidden), pagination },
    getCoreRowModel: getCoreRowModel<Row>(),
    getFilteredRowModel: getFilteredRowModel<Row>(),
    getPaginationRowModel: getPaginationRowModel<Row>(),
  };
  return function useV8(columnFilters) {
    const table = useReactTable({ ...options, defaultColumn: { filterFn }, state: { columnFilters } });
    return {
      ids: table.getRowModel().rows.map((row) => row.original.id),
      visible: table.getVisibleLeafColumns().map((column) => column.id),
      page: table.getState().pagination.pageIndex,
      pages: table.getPageCount(),
      setPage: table.setPageIndex,
    };
  };
}

const during = { start: '2026-03-01', end: '2026-03-01' };
const operatorCases: [RowFilter, string][] = [
  [{ field: 'name', op: 'contains', value: 'north' }, 'ad'],
  [{ field: 'name', op: 'notContains', value: 'north' }, 'bc'],
  [{ field: 'name', op: 'is', value: 'harbor' }, 'b'],
  [{ field: 'name', op: 'isNot', value: 'harbor' }, 'acd'],
  [{ field: 'mrr', op: 'eq', value: 20 }, 'b'],
  [{ field: 'mrr', op: 'neq', value: 20 }, 'acd'],
  [{ field: 'mrr', op: 'gt', value: 20 }, 'd'],
  [{ field: 'mrr', op: 'gte', value: 20 }, 'bd'],
  [{ field: 'mrr', op: 'lt', value: 20 }, 'a'],
  [{ field: 'mrr', op: 'lte', value: 20 }, 'ab'],
  [{ field: 'mrr', op: 'between', value: [10, 20] }, 'ab'],
  [{ field: 'status', op: 'is', value: 'active' }, 'ad'],
  [{ field: 'status', op: 'isNot', value: 'active' }, 'bc'],
  [{ field: 'tags', op: 'isAnyOf', value: ['x', 'y'] }, 'abd'],
  [{ field: 'tags', op: 'isNoneOf', value: ['y'] }, 'cd'],
  [{ field: 'tags', op: 'isAllOf', value: ['x', 'y'] }, 'a'],
  [{ field: 'since', op: 'between', value: during }, 'ab'],
  [{ field: 'since', op: 'notBetween', value: during }, 'cd'],
];

it('the cases below cover every built-in operator', () => {
  const all = (fields as readonly AnyFilterField[]).flatMap(({ key, operators }) =>
    operators.map((op) => `${key}.${op.key}`),
  );
  expect(operatorCases.map(([{ field, op }]) => `${field}.${op}`)).toEqual(all);
});

describe.each([
  ['v9', createV9],
  ['v8', createV8],
])('TanStack Table %s', (_, createTable) => {
  // Filters are turned into column filters on every render, without useMemo, as a user would write it.
  async function renderTable(initial: readonly RowFilter[], options: Partial<TableOptions> = {}) {
    const { filterFn, toColumnFilters } = createTableFilters({ fields });
    const useTestTable = createTable({ filterFn, ...options });
    return renderHook((filters: readonly RowFilter[] = initial) => useTestTable(toColumnFilters(filters)), {
      initialProps: initial,
    });
  }

  it.each(operatorCases)('%o', async (filter, expected) => {
    const { result } = await renderTable([filter]);
    expect(result.current.ids.join('')).toBe(expected);
  });

  it('shows every row without filters', async () => {
    const { result } = await renderTable([]);
    expect(result.current.ids.join('')).toBe('abcd');
  });

  it('applies two filters of one field, and filters of other fields', async () => {
    const { result, rerender } = await renderTable([
      { field: 'mrr', op: 'gt', value: 10 },
      { field: 'mrr', op: 'lt', value: 30 },
    ]);
    expect(result.current.ids).toEqual(['b']);
    await rerender([
      { field: 'mrr', op: 'gte', value: 10 },
      { field: 'name', op: 'contains', value: 'north' },
      { field: 'mrr', op: 'lt', value: 30 },
    ]);
    expect(result.current.ids).toEqual(['a']);
  });

  it('runs custom matchers', async () => {
    const custom = [
      textField({
        key: 'name',
        label: 'Name',
        operators: [
          ...textOperators,
          { key: 'startsWith', label: 'starts with' },
          { key: 'isEmpty', label: 'is empty', arity: 'none' },
        ],
      }),
    ];
    const { filterFn, toColumnFilters } = createTableFilters({
      fields: custom,
      matchers: {
        name: { startsWith: (cell, value) => String(cell).startsWith(value), isEmpty: (cell) => cell === null },
      },
    });
    const useTestTable = createTable({ filterFn });
    const initialProps: Filter<typeof custom>[] = [{ field: 'name', op: 'startsWith', value: 'North' }];
    const { result, rerender } = await renderHook(
      (filters: Filter<typeof custom>[] = initialProps) => useTestTable(toColumnFilters(filters)),
      { initialProps },
    );
    expect(result.current.ids).toEqual(['a', 'd']);
    await rerender([{ field: 'name', op: 'isEmpty' }]);
    expect(result.current.ids).toEqual(['c']);
  });

  it('finds columns with other ids through columnIds, also one column for two fields', async () => {
    const two = [...fields, numberField({ key: 'budget', label: 'Budget' })] as const;
    const { filterFn, toColumnFilters } = createTableFilters({
      fields: two,
      columnIds: { mrr: 'revenue', budget: 'revenue' },
    });
    const useTestTable = createTable({ filterFn, ids: { mrr: 'revenue' } });
    const filters: Filter<typeof two>[] = [
      { field: 'mrr', op: 'gt', value: 10 },
      { field: 'budget', op: 'lt', value: 30 },
      { field: 'status', op: 'is', value: 'trial' },
    ];
    expect(toColumnFilters(filters).map(({ id }) => id)).toEqual(['revenue', 'status']);
    const { result } = await renderHook(() => useTestTable(toColumnFilters(filters)));
    expect(result.current.ids).toEqual(['b']);
  });

  it('filters by a hidden column', async () => {
    const { result } = await renderTable([{ field: 'status', op: 'is', value: 'active' }], { hidden: ['status'] });
    expect(result.current.visible).toEqual(['name', 'mrr', 'tags', 'since']);
    expect(result.current.ids).toEqual(['a', 'd']);
  });

  describe('paging', () => {
    const many = Array.from({ length: 20 }, (_, i): Row => ({ ...(rows[0] as Row), id: String(i), mrr: i }));
    // The page is reset after the render, in a microtask or a state update.
    const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

    it('goes back to the first page when the filters change, and only then', async () => {
      const { result, rerender, act } = await renderTable([], { data: many });
      const none: RowFilter[] = [];
      await rerender(none);
      await act(settle);
      await act(() => {
        result.current.setPage(3);
      });
      await rerender(none);
      await act(settle);
      expect(result.current).toMatchObject({ page: 3, pages: 5, ids: ['12', '13', '14', '15'] });

      const some: RowFilter[] = [{ field: 'mrr', op: 'gte', value: 10 }];
      await rerender(some);
      await act(settle);
      expect(result.current).toMatchObject({ page: 0, pages: 3, ids: ['10', '11', '12', '13'] });

      await act(() => {
        result.current.setPage(2);
      });
      await rerender(some);
      await act(settle);
      expect(result.current).toMatchObject({ page: 2, ids: ['18', '19'] });
    });

    it('keeps two tables that share the filters apart', async () => {
      const { filterFn, toColumnFilters } = createTableFilters({ fields });
      const useFirst = createTable({ filterFn, data: many });
      const useSecond = createTable({ filterFn, data: many });
      const low: RowFilter[] = [{ field: 'mrr', op: 'lt', value: 10 }];
      const high: RowFilter[] = [{ field: 'mrr', op: 'gte', value: 10 }];
      const render = vi.fn();
      const { result, rerender, act } = await renderHook(() => {
        render();
        // Without a stable result each table would reset its page and render again, forever.
        if (render.mock.calls.length > 50) throw new Error('render loop');
        return { first: useFirst(toColumnFilters(low)), second: useSecond(toColumnFilters(high)) };
      });
      await act(settle);
      await act(() => {
        result.current.first.setPage(1);
        result.current.second.setPage(2);
      });
      await rerender();
      await act(settle);
      expect(result.current.first).toMatchObject({ page: 1, pages: 3, ids: ['4', '5', '6', '7'] });
      expect(result.current.second).toMatchObject({ page: 2, pages: 3, ids: ['18', '19'] });
      expect(render.mock.calls.length).toBeLessThan(10);
    });
  });
});

describe('toColumnFilters', () => {
  it('groups the filters by column and leaves them as they are', () => {
    const { toColumnFilters } = createTableFilters({ fields });
    const filters: RowFilter[] = [
      { field: 'mrr', op: 'gt', value: 1 },
      { field: 'name', op: 'is', value: 'a' },
      { field: 'mrr', op: 'lt', value: 5 },
    ];
    expect(toColumnFilters(filters)).toEqual([
      { id: 'mrr', value: [filters[0], filters[2]] },
      { id: 'name', value: [filters[1]] },
    ]);
    expect(toColumnFilters([])).toEqual([]);
  });

  it('gives filters with a value of the wrong type that the table can run, and that match no rows', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const all = [
      textField({ key: 'name', label: 'Name' }),
      numberField({ key: 'mrr', label: 'MRR' }),
      enumField({ key: 'status', label: 'Status', items: ['1'], ...keys }),
      multiEnumField({ key: 'tags', label: 'Tags', items: ['1'], ...keys }),
      dateField({ key: 'since', label: 'Since' }),
    ];
    const { filterFn, toColumnFilters } = createTableFilters({ fields: all });
    const row = { getValue: (id: string) => rows[0]?.[id as keyof Row] };
    for (const field of all)
      for (const op of field.operators)
        for (const value of wrongValues(field.type, op.arity)) {
          const [column] = toColumnFilters([{ field: field.key, op: op.key, value } as never]);
          const test = filterFn.resolveFilterValue(column?.value as never);
          expect(filterFn(row, column?.id ?? '', test), `${field.key}.${op.key} ${JSON.stringify(value)}`).toBe(false);
        }
    vi.restoreAllMocks();
  });

  it('returns the same array for the same filters, whatever was asked in between', () => {
    const { toColumnFilters } = createTableFilters({ fields });
    const first: RowFilter[] = [{ field: 'mrr', op: 'gt', value: 1 }];
    const second: RowFilter[] = [{ field: 'mrr', op: 'gt', value: 1 }];
    const result = toColumnFilters(first);
    expect(toColumnFilters(second)).not.toBe(result);
    expect(toColumnFilters(first)).toBe(result);
  });
});
