import type { FilterArity, FilterOperator, UntypedFilter } from '../filterbar/schema';
import { dateField, enumField, multiEnumField, numberField, textField } from '../filterbar/schema';

const arities = ['none', 'single', 'range', 'list'] as const satisfies readonly FilterArity[];
const operators = arities.map((arity) => ({ key: arity, label: arity, arity })) satisfies FilterOperator[];
const options = {
  items: [{ id: 1 }, { id: 2 }],
  itemToKey: (item: { id: number }) => item.id,
  itemToString: (item: { id: number } | null) => String(item?.id ?? ''),
};

/** One field of each built-in type, with an operator of each arity next to its own. */
export const fieldsOfEveryType = [
  textField({ key: 'text', label: 'Text', operators }),
  numberField({ key: 'number', label: 'Number', operators }),
  dateField({ key: 'date', label: 'Date', operators, timeZone: 'UTC' }),
  enumField({ key: 'enum', label: 'Enum', operators, ...options }),
  multiEnumField({ key: 'multiEnum', label: 'Multi', operators, ...options }),
];

const march = { start: '2026-03-01', end: '2026-03-14' };
const right: Record<string, unknown> = { text: 'a', number: 1, date: march, enum: '1', multiEnum: '1' };
const values = [
  null,
  undefined,
  5,
  '1',
  march,
  {},
  { start: 1, end: 2 },
  { start: null, end: null },
  Object.create(null) as object,
  Number.NaN,
  true,
];

function hasRightType(type: string, value: unknown): boolean {
  if (type === 'number') return Number.isFinite(value);
  return type === 'date' ? value === march : typeof value === 'string';
}

/** Values of the wrong type or shape for a field type and an arity, as JSON from storage or an API could hold. */
export function wrongValues(type: string, arity: FilterArity): unknown[] {
  const wrong = values.filter((value) => !hasRightType(type, value));
  if (arity === 'none') return values.filter((value) => value !== undefined);
  if (arity === 'single') return [...wrong, [], [right[type]]];
  return [
    ...values,
    ...wrong.flatMap((value) => [
      [value, value],
      [right[type], value],
    ]),
  ];
}

export const wrongFilters: readonly UntypedFilter[] = fieldsOfEveryType.flatMap((field) =>
  arities.flatMap((arity) => wrongValues(field.type, arity).map((value) => ({ field: field.key, op: arity, value }))),
);
