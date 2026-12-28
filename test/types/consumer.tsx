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
import { MultiSelect } from 'react-datakit/multiselect';
import { Sparkline } from 'react-datakit/sparkline';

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
