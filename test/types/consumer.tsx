import {
  columnFilteringFeature,
  createFilteredRowModel,
  tableFeatures,
  type ColumnDef,
  type ColumnFiltersState,
} from '@tanstack/react-table';
import { Combobox } from 'react-datakit/combobox';
import { DateRangePicker } from 'react-datakit/daterangepicker';
import { FilterBar } from 'react-datakit/filterbar';
import { createRowFilter } from 'react-datakit/filterbar/match';
import {
  enumField,
  filtersFromSearchParams,
  numberField,
  textField,
  textOperators,
} from 'react-datakit/filterbar/schema';
import { createTableFilters } from 'react-datakit/filterbar/tanstack';
import { MultiSelect } from 'react-datakit/multiselect';
import { Sparkline } from 'react-datakit/sparkline';
import type { ColumnDef as ColumnDef8, ColumnFiltersState as ColumnFiltersState8 } from 'react-table-8';

interface Account {
  id: number;
  name: string;
  owner?: string;
  revenue: number[];
}

const itemProps = {
  itemToKey: (account: Account) => account.id,
  itemToString: (account: Account | null) => account?.name ?? '',
};
const fields = [
  textField({
    key: 'name',
    label: 'Name',
    operators: [...textOperators, { key: 'startsWith', label: 'starts with' }],
  }),
  enumField({ key: 'owner', label: 'Owner', items: ['ana'], itemToKey: String, itemToString: String }),
  numberField({ key: 'revenue', label: 'Revenue' }),
];
const accessors = { revenue: (row: Account) => row.revenue.at(-1) };
const matchers = { name: { startsWith: (cell: unknown, value: string) => String(cell).startsWith(value) } };

const accountFilter = createRowFilter({ fields, accessors, matchers });
// @ts-expect-error: `startsWith` has no matcher
createRowFilter({ fields, accessors });

const tableFilters = createTableFilters({ fields, columnIds: { revenue: 'mrr' }, matchers });
// @ts-expect-error: `startsWith` has no matcher
createTableFilters({ fields });
export const features = tableFeatures({
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { filterBar: tableFilters.filterFn },
});
export const column9: ColumnDef<typeof features, Account> = { accessorKey: 'name', filterFn: 'filterBar' };
export const column8: ColumnDef8<Account> = { accessorKey: 'name', filterFn: tableFilters.filterFn };
export const state9: ColumnFiltersState = tableFilters.toColumnFilters([{ field: 'name', op: 'is', value: 'a' }]);
export const state8: ColumnFiltersState8 = state9;

export function Accounts({ accounts, query }: { accounts: Account[]; query: string }) {
  const { filters } = filtersFromSearchParams(query, fields);
  const rows: Account[] = accounts.filter(accountFilter(filters));
  // @ts-expect-error: a row has no `name`
  accounts.map((account) => ({ id: account.id })).filter(createRowFilter({ fields, matchers })(filters));
  return (
    <>
      <FilterBar fields={fields} defaultValue={[{ field: 'revenue', op: 'gt', value: 5 }]} />
      {/* @ts-expect-error: `revenue` takes a number */}
      <FilterBar fields={fields} defaultValue={[{ field: 'revenue', op: 'gt', value: 'x' }]} />
      <Combobox items={rows} {...itemProps}>
        <Combobox.Input />
      </Combobox>
      <MultiSelect items={rows} {...itemProps}>
        <MultiSelect.Input />
      </MultiSelect>
      <DateRangePicker>
        <DateRangePicker.Trigger />
      </DateRangePicker>
      <Sparkline data={rows[0]?.revenue ?? []} label="Revenue">
        <Sparkline.Line />
      </Sparkline>
    </>
  );
}
