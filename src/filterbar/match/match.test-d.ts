import { expectTypeOf } from 'vitest';
import { dateField, enumField, numberField, textField, textOperators, type Filter } from '../schema';
import { createRowFilter } from './index';

interface Account {
  name: string;
  status: string;
  owner?: string;
  revenue: number[];
}
declare const account: Account;
declare const accounts: Account[];

const keyed = { items: ['a'], itemToKey: (item: string) => item, itemToString: (item: string | null) => item ?? '' };
const fields = [
  textField({ key: 'name', label: 'Name' }),
  enumField({ key: 'status', label: 'Status', ...keyed }),
  enumField({ key: 'owner', label: 'Owner', ...keyed }),
];
const filters: Filter<typeof fields>[] = [];

expectTypeOf(accounts.filter(createRowFilter({ fields })(filters))).toEqualTypeOf<Account[]>();
// @ts-expect-error: `name` has no `gt`
createRowFilter({ fields })([{ field: 'name', op: 'gt', value: 1 }]);

const withContract = [...fields, dateField({ key: 'contract', label: 'Contract' })] as const;
// @ts-expect-error: a row has no `contract`, and there is no accessor for it
createRowFilter({ fields: withContract })([])(account);
accounts.filter(createRowFilter({ fields: withContract, accessors: { contract: (row: Account) => row.name } })([]));
// @ts-expect-error: no field has the key `nope`
createRowFilter({ fields, accessors: { nope: (row: Account) => row.name } });

createRowFilter({ fields: [textField({ key: 'name', label: 'Name' })] });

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
  // The key of a built-in operator, but it takes a list, so the built-in rule doesn't fit.
  numberField({ key: 'size', label: 'Size', operators: [{ key: 'eq', label: 'is one of', arity: 'list' }] }),
];
// @ts-expect-error: custom operators need matchers
createRowFilter({ fields: custom });
// @ts-expect-error: `size.eq` has no matcher
createRowFilter({ fields: custom, matchers: { name: { startsWith: () => true, isEmpty: () => true } } });
createRowFilter({
  fields: custom,
  matchers: {
    name: {
      startsWith: (cell, value) => {
        expectTypeOf(cell).toEqualTypeOf<unknown>();
        expectTypeOf(value).toEqualTypeOf<string>();
        return true;
      },
      isEmpty: (cell) => cell === '',
    },
    size: {
      eq: (_, value) => {
        expectTypeOf(value).toEqualTypeOf<readonly number[]>();
        return true;
      },
    },
  },
});
