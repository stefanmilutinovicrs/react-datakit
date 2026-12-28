import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  tableFeatures,
  type ColumnFiltersState,
} from '@tanstack/react-table';
import type { ColumnDef, ColumnFiltersState as ColumnFiltersState8 } from 'react-table-8';
import { expectTypeOf } from 'vitest';
import { numberField, textField, textOperators } from '../schema';
import { createTableFilters } from './index';

interface Account {
  name: string;
  mrr: number;
}

const fields = [textField({ key: 'name', label: 'Name' }), numberField({ key: 'mrr', label: 'MRR' })];
const { filterFn, toColumnFilters } = createTableFilters({ fields, columnIds: { mrr: 'revenue' } });

export const features = tableFeatures({
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { filterBar: filterFn },
});
const helper = createColumnHelper<typeof features, Account>();
helper.columns([helper.accessor('name', { filterFn: 'filterBar' }), helper.accessor('mrr', { filterFn })]);
export const column8: ColumnDef<Account> = { accessorKey: 'name', filterFn };

const columnFilters = toColumnFilters([{ field: 'mrr', op: 'gt', value: 5 }]);
expectTypeOf(columnFilters).toExtend<ColumnFiltersState>();
expectTypeOf(columnFilters).toExtend<ColumnFiltersState8>();

// @ts-expect-error: `mrr` takes a number
toColumnFilters([{ field: 'mrr', op: 'gt', value: 'x' }]);
// @ts-expect-error: no field has the key `nope`
createTableFilters({ fields, columnIds: { nope: 'name' } });

const custom = [
  textField({ key: 'name', label: 'Name', operators: [...textOperators, { key: 'startsWith', label: 'starts with' }] }),
];
// @ts-expect-error: `startsWith` has no matcher
createTableFilters({ fields: custom });
createTableFilters({
  fields: custom,
  matchers: {
    name: {
      startsWith: (cell, value) => {
        expectTypeOf(cell).toEqualTypeOf<unknown>();
        expectTypeOf(value).toEqualTypeOf<string>();
        return true;
      },
    },
  },
});
