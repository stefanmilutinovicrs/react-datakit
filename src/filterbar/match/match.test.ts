import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dateField,
  enumField,
  multiEnumField,
  numberField,
  numberOperators,
  textField,
  textOperators,
  type FilterDateRange,
  type FilterField,
} from '../schema';
import { wrongValues } from '../../test/wrongValues';
import { createRowFilter } from './index';

const options = {
  items: [{ id: 1 }, { id: 2 }, { id: 3 }],
  itemToKey: (item: { id: number }) => item.id,
  itemToString: (item: { id: number } | null) => String(item?.id ?? ''),
};
const fields = [
  textField({ key: 'text', label: 'Text' }),
  numberField({ key: 'number', label: 'Number' }),
  enumField({ key: 'enum', label: 'Enum', ...options }),
  multiEnumField({ key: 'multi', label: 'Multi', ...options }),
];
const rowFilter = createRowFilter({ fields });
type Filters = Parameters<typeof rowFilter>[0];
const matches = (filter: Filters[number], cell: unknown) => rowFilter([filter])({ [filter.field]: cell });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('text operators', () => {
  it.each([
    ['contains', 'North', true],
    ['contains', 'the north', true],
    ['contains', 'South', false],
    ['contains', null, false],
    ['contains', undefined, false],
    ['notContains', 'the north', false],
    ['notContains', 'South', true],
    ['notContains', null, true],
    ['is', 'NORTH', true],
    ['is', 'the north', false],
    ['is', null, false],
    ['isNot', 'NORTH', false],
    ['isNot', 'the north', true],
    ['isNot', undefined, true],
  ] as const)('%s "north" on %j is %s', (op, cell, expected) => {
    expect(matches({ field: 'text', op, value: 'north' }, cell)).toBe(expected);
  });

  it('keep accents apart and read numbers as text', () => {
    expect(matches({ field: 'text', op: 'contains', value: 'petrovic' }, 'Ana Petrović')).toBe(false);
    expect(matches({ field: 'text', op: 'contains', value: '20' }, 1203)).toBe(true);
  });
});

describe('number operators', () => {
  it.each([
    ['eq', [4, false], [5, true], [6, false], [null, false]],
    ['neq', [4, true], [5, false], [6, true], [null, true]],
    ['gt', [4, false], [5, false], [6, true], [null, false]],
    ['gte', [4, false], [5, true], [6, true], [null, false]],
    ['lt', [4, true], [5, false], [6, false], [null, false]],
    ['lte', [4, true], [5, true], [6, false], [null, false]],
  ] as const)('%s 5', (op, ...cells) => {
    for (const [cell, expected] of cells) expect(matches({ field: 'number', op, value: 5 }, cell)).toBe(expected);
  });

  it('include both ends of a range', () => {
    const inRange = (cell: unknown) => matches({ field: 'number', op: 'between', value: [1, 3] }, cell);
    expect([0, 1, 2, 3, 4].map(inRange)).toEqual([false, true, true, true, false]);
  });

  it('read numeric text, and never treat an empty cell as 0', () => {
    expect(matches({ field: 'number', op: 'eq', value: 5 }, '5')).toBe(true);
    for (const cell of [null, undefined, '', ' ', 'abc']) {
      expect(matches({ field: 'number', op: 'eq', value: 0 }, cell)).toBe(false);
      expect(matches({ field: 'number', op: 'lte', value: 0 }, cell)).toBe(false);
      expect(matches({ field: 'number', op: 'between', value: [-1, 1] }, cell)).toBe(false);
      expect(matches({ field: 'number', op: 'neq', value: 0 }, cell)).toBe(true);
    }
  });
});

describe('enum operators', () => {
  it.each([
    ['is', 1, true],
    ['is', '1', true],
    ['is', 2, false],
    ['is', null, false],
    ['isNot', 1, false],
    ['isNot', 2, true],
    ['isNot', null, true],
  ] as const)('%s 1 on %j is %s', (op, cell, expected) => {
    expect(matches({ field: 'enum', op, value: '1' }, cell)).toBe(expected);
  });

  it.each([
    ['isAnyOf', [2, 3], true],
    ['isAnyOf', [3], false],
    ['isAnyOf', 1, true],
    ['isAnyOf', [], false],
    ['isAnyOf', null, false],
    ['isNoneOf', [2, 3], false],
    ['isNoneOf', [3], true],
    ['isNoneOf', [], true],
    ['isNoneOf', null, true],
    ['isAllOf', [3, 2, 1], true],
    ['isAllOf', [2, 3], false],
    ['isAllOf', 1, false],
    ['isAllOf', null, false],
  ] as const)('%s 1, 2 on %j is %s', (op, cell, expected) => {
    expect(matches({ field: 'multi', op, value: ['1', '2'] }, cell)).toBe(expected);
  });
});

describe('date operators', () => {
  const during = (value: FilterDateRange, timeZone: string | undefined, cell: unknown) => {
    const filter = createRowFilter({ fields: [dateField({ key: 'date', label: 'Date', timeZone })] });
    const row = { date: cell };
    const inside = filter([{ field: 'date', op: 'between', value }])(row);
    expect(filter([{ field: 'date', op: 'notBetween', value }])(row)).toBe(!inside);
    return inside;
  };
  const day = (date: string) => ({ start: date, end: date });

  it.each([
    ['Europe/Belgrade', '2026-02-28T23:00:00.000Z', '2026-03-01T22:59:59.999Z'],
    ['Pacific/Auckland', '2026-02-28T11:00:00.000Z', '2026-03-01T10:59:59.999Z'],
    ['America/Los_Angeles', '2026-03-01T08:00:00.000Z', '2026-03-02T07:59:59.999Z'],
  ])('cover the whole day in %s', (timeZone, first, last) => {
    const inside = (cell: unknown) => during(day('2026-03-01'), timeZone, cell);
    for (const text of [first, last]) {
      expect(inside(text)).toBe(true);
      expect(inside(new Date(text))).toBe(true);
      expect(inside(Date.parse(text))).toBe(true);
    }
    expect(inside(Date.parse(first) - 1)).toBe(false);
    expect(inside(Date.parse(last) + 1)).toBe(false);
  });

  it.each([
    ['starts', '2026-03-29', '2026-03-28T23:00:00.000Z', '2026-03-29T21:59:59.999Z'],
    ['ends', '2026-10-25', '2026-10-24T22:00:00.000Z', '2026-10-25T22:59:59.999Z'],
  ])('cover the whole day on which summer time %s', (_, date, first, last) => {
    const inside = (cell: unknown) => during(day(date), 'Europe/Belgrade', cell);
    expect([Date.parse(first) - 1, first, last, Date.parse(last) + 1].map(inside)).toEqual([false, true, true, false]);
  });

  it('match no instant on a day the time zone skipped, and both sides of it in a longer range', () => {
    const around = ['2011-12-30T09:59:59.999Z', '2011-12-30T10:00:00.000Z'];
    const inside = (value: FilterDateRange) => around.map((cell) => during(value, 'Pacific/Apia', cell));
    expect(inside(day('2011-12-30'))).toEqual([false, false]);
    expect(inside({ start: '2011-12-29', end: '2011-12-30' })).toEqual([true, false]);
    expect(inside({ start: '2011-12-30', end: '2011-12-31' })).toEqual([false, true]);
  });

  it('compare YYYY-MM-DD text as a calendar day in every time zone', () => {
    const value = { start: '2026-03-01', end: '2026-03-02' };
    for (const timeZone of ['Pacific/Auckland', 'America/Los_Angeles', undefined]) {
      const cells = ['2026-02-28', '2026-03-01', '2026-03-02', '2026-03-03'];
      expect(cells.map((cell) => during(value, timeZone, cell))).toEqual([false, true, true, false]);
    }
  });

  it('never match an empty or unreadable cell', () => {
    for (const cell of [null, undefined, '', 'soon', new Date(NaN)])
      expect(during({ start: '1960-01-01', end: '2030-01-01' }, 'UTC', cell)).toBe(false);
  });
});

describe('rows', () => {
  interface Account {
    text: string;
    revenue: number[];
  }
  const accounts: Account[] = [
    { text: 'Northwind', revenue: [10, 20] },
    { text: 'Northern Labs', revenue: [90, 5] },
    { text: 'Harbor', revenue: [15, 25] },
  ];
  const accountFilter = createRowFilter({
    fields: [textField({ key: 'text', label: 'Name' }), numberField({ key: 'revenue', label: 'Revenue' })],
    accessors: { revenue: (row: Account) => row.revenue.at(-1) },
  });

  it('must pass every filter, also two filters of one field', () => {
    const names = (filters: Parameters<typeof accountFilter>[0]) =>
      accounts.filter(accountFilter(filters)).map((account) => account.text);
    expect(names([])).toEqual(['Northwind', 'Northern Labs', 'Harbor']);
    expect(names([{ field: 'text', op: 'contains', value: 'north' }])).toEqual(['Northwind', 'Northern Labs']);
    expect(
      names([
        { field: 'revenue', op: 'gt', value: 10 },
        { field: 'text', op: 'contains', value: 'r' },
        { field: 'revenue', op: 'lt', value: 25 },
      ]),
    ).toEqual(['Northwind']);
  });
});

describe('a value of the wrong type', () => {
  const all = [...fields, dateField({ key: 'date', label: 'Date', timeZone: 'UTC' })];
  const filterAll = createRowFilter({ fields: all });
  const cells = [null, undefined, '', 'a', 1, '2026-03-05', new Date(0), ['1', '2'], {}];

  it.each(
    all.flatMap((field) => field.operators.map(({ key, arity }) => [field.key, key, arity, field.type] as const)),
  )('matches no rows and is reported: %s.%s', (field, op, arity, type) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const values = wrongValues(type, arity);
    for (const value of values) {
      const filter = { field, op, value } as never;
      const test = filterAll([filter]) as (row: unknown) => boolean;
      for (const cell of cells) expect(test({ [field]: cell }), JSON.stringify(value)).toBe(false);
    }
    expect(error).toHaveBeenCalledTimes(values.length);
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining(`invalid value for the filter "${field}.${op}"`));
  });

  it('matches no rows for a date that does not exist', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const value = { start: '2026-02-30', end: '2026-03-01' };
    for (const op of ['between', 'notBetween'] as const)
      expect(filterAll([{ field: 'date', op, value }])({ date: '2026-03-01' } as never)).toBe(false);
  });

  it('does not reach a custom matcher', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const startsWith = vi.fn((cell: unknown, value: string) => String(cell).startsWith(value.trim()));
    const custom = [
      textField({ key: 'text', label: 'Text', operators: [{ key: 'startsWith', label: 'starts with' }] }),
    ] as const;
    const test = createRowFilter({ fields: custom, matchers: { text: { startsWith } } });
    expect(test([{ field: 'text', op: 'startsWith', value: 5 as never }])({ text: '5' })).toBe(false);
    expect(startsWith).not.toHaveBeenCalled();
    expect(test([{ field: 'text', op: 'startsWith', value: 'a' }])({ text: 'abc' })).toBe(true);
  });

  it('leaves values that are only outside the rules of the field to the operator', () => {
    const limited = createRowFilter({ fields: [numberField({ key: 'n', label: 'N', min: 0 })] });
    expect(limited([{ field: 'n', op: 'gt', value: -5 }])({ n: 1 })).toBe(true);
    expect(matches({ field: 'text', op: 'contains', value: '' }, 'a')).toBe(true);
    expect(matches({ field: 'multi', op: 'isNoneOf', value: [] }, ['1'])).toBe(true);
  });
});

describe('matchers', () => {
  it('run custom operators and custom field types', () => {
    const flag = {
      key: 'active',
      label: 'Active',
      type: 'boolean',
      operators: [{ key: 'is', label: 'is' }],
      format: String,
      serializeValue: String,
      parseValue: (text) => text === 'true',
    } as const satisfies FilterField<'active', 'boolean', boolean>;
    const filter = createRowFilter({
      fields: [
        textField({
          key: 'name',
          label: 'Name',
          operators: [...textOperators, { key: 'startsWith', label: 'starts with' }],
        }),
        numberField({
          key: 'price',
          label: 'Price',
          operators: [...numberOperators, { key: 'isEmpty', label: 'is empty', arity: 'none' }],
        }),
        flag,
      ],
      matchers: {
        name: { startsWith: (cell, value) => String(cell).startsWith(value) },
        price: { isEmpty: (cell) => cell === null },
        active: { is: (cell, value) => cell === value },
      },
    });
    const row = { name: 'Northwind', price: null, active: true };
    expect(filter([{ field: 'name', op: 'startsWith', value: 'North' }])(row)).toBe(true);
    expect(filter([{ field: 'name', op: 'startsWith', value: 'wind' }])(row)).toBe(false);
    expect(filter([{ field: 'name', op: 'contains', value: 'WIND' }])(row)).toBe(true);
    expect(filter([{ field: 'price', op: 'isEmpty' }])(row)).toBe(true);
    expect(filter([{ field: 'active', op: 'is', value: false }])(row)).toBe(false);
  });

  describe('that are missing', () => {
    const filters = [{ field: 'text', op: 'startsWith', value: 'a' }] as unknown as Filters;
    const row: Record<string, unknown> = { text: 'abc' };

    it('are reported in development, and the filter matches no rows', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(rowFilter(filters)(row)).toBe(false);
      expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"text.startsWith"'));
      expect(rowFilter([{ field: 'gone', op: 'is', value: 'a' }] as unknown as Filters)(row)).toBe(false);
      expect(error).toHaveBeenLastCalledWith(expect.stringContaining('"gone.is"'));
    });

    // In the browser projects Vite has already replaced process.env.NODE_ENV.
    it.skipIf(typeof window !== 'undefined')('are not reported in production', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.stubEnv('NODE_ENV', 'production');
      expect(rowFilter(filters)(row)).toBe(false);
      expect(error).not.toHaveBeenCalled();
    });
  });
});
