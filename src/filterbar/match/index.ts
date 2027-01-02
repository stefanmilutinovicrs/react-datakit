import { isDev } from '../../shared/isDev';
import {
  toDateRange,
  validateFilter,
  type AnyFilterField,
  type DateFilterField,
  type dateOperators,
  type enumOperators,
  type Filter,
  type FilterDateRange,
  type FilterField,
  type FilterOf,
  type multiEnumOperators,
  type numberOperators,
  type textOperators,
  type UntypedFilter,
} from '../schema';

type BuiltInFilter<TType> = TType extends 'text'
  ? FilterOf<FilterField<string, 'text', string, typeof textOperators>>
  : TType extends 'number'
    ? FilterOf<FilterField<string, 'number', number, typeof numberOperators>>
    : TType extends 'date'
      ? FilterOf<FilterField<string, 'date', FilterDateRange, typeof dateOperators>>
      : TType extends 'enum'
        ? FilterOf<FilterField<string, 'enum', string, typeof enumOperators>>
        : TType extends 'multiEnum'
          ? FilterOf<FilterField<string, 'multiEnum', string, typeof multiEnumOperators>>
          : never;

type CustomFilterOf<TField> = TField extends AnyFilterField
  ? Exclude<FilterOf<TField>, BuiltInFilter<TField['type']>>
  : never;

/** The filters of the given fields that no built-in rule covers. */
type CustomFilter<TFields extends readonly AnyFilterField[]> = CustomFilterOf<TFields[number]>;

type ValueOf<TFilter> = TFilter extends { readonly value: infer TValue } ? TValue : undefined;

/**
 * Rules for custom operators and field types, by field key and operator key: whether the cell of a row passes a
 * filter with the given value.
 *
 * @experimental
 */
export type FilterMatchers<TFields extends readonly AnyFilterField[]> = {
  readonly [TKey in CustomFilter<TFields>['field']]: {
    readonly [TOp in Extract<CustomFilter<TFields>, { readonly field: TKey }>['op']]: (
      cell: unknown,
      value: ValueOf<Extract<CustomFilter<TFields>, { readonly field: TKey; readonly op: TOp }>>,
    ) => boolean;
  };
};

export type RowFilterOptions<
  TFields extends readonly AnyFilterField[],
  TRow = unknown,
  TAccessorKey extends TFields[number]['key'] = never,
> = {
  fields: TFields;
  /**
   * Reads the cell of a field from a row. Default: the row's property with the field's key. For `enumField` and
   * `multiEnumField` it returns item keys, not items.
   */
  accessors?: { readonly [TKey in TAccessorKey]: (row: TRow) => unknown } | undefined;
} & ([CustomFilter<TFields>] extends [never]
  ? { matchers?: undefined }
  : // TypeScript widens the operators of fields written inline, so it can't tell if any of them is custom.
    string extends CustomFilter<TFields>['op']
    ? { matchers?: FilterMatchers<TFields> | undefined }
    : {
        /** Required for operators and field types that aren't built in. */
        matchers: FilterMatchers<TFields>;
      });

// `keyof` rather than a required property, so a row may leave out an optional one.
type MissingKey<TRow, TKey> = Exclude<TKey, TRow extends unknown ? keyof TRow : never>;

type Test = (cell: unknown) => boolean;
type UntypedMatchers = Readonly<
  Record<string, Readonly<Record<string, (cell: unknown, value: unknown) => boolean>> | undefined>
>;

function toText(value: unknown): string {
  const text = (value ?? '') as string | number;
  return String(text).toLowerCase();
}

function toNumber(cell: unknown): number {
  // Number() reads null and blank text as 0.
  return toText(cell).trim() === '' ? NaN : Number(cell);
}

const toKeys = (cell: unknown) => (cell == null ? [] : Array.isArray(cell) ? cell : [cell]).map(String);

function not(test: Test): Test {
  return (cell) => !test(cell);
}

function numberTest(compare: (cell: number) => boolean): Test {
  return (cell) => compare(toNumber(cell));
}

function anyKey(keys: readonly string[]): Test {
  return (cell) => toKeys(cell).some((key) => keys.includes(key));
}

function duringDays(days: FilterDateRange, timeZone: string | undefined): Test {
  const { start, end } = toDateRange(days, timeZone);
  return (cell) => {
    if (cell == null) return false;
    // Date would read a plain day as midnight UTC, which is another day in some time zones.
    if (typeof cell === 'string' && /^\d{4}-\d\d-\d\d$/.test(cell)) return cell >= days.start && cell <= days.end;
    const instant = new Date(cell as Date | number | string);
    return instant >= start && instant <= end;
  };
}

function builtInTests(field: AnyFilterField, { op, value }: UntypedFilter): Partial<Record<string, Test>> {
  switch (field.type) {
    case 'text': {
      const text = toText(value);
      const contains: Test = (cell) => toText(cell).includes(text);
      const is: Test = (cell) => toText(cell) === text;
      return { contains, notContains: not(contains), is, isNot: not(is) };
    }
    case 'number': {
      const n = value as number;
      const [from, to] = Array.isArray(value) ? (value as number[]) : [];
      const eq = numberTest((cell) => cell === n);
      return {
        eq,
        neq: not(eq),
        gt: numberTest((cell) => cell > n),
        gte: numberTest((cell) => cell >= n),
        lt: numberTest((cell) => cell < n),
        lte: numberTest((cell) => cell <= n),
        between: numberTest((cell) => cell >= (from as number) && cell <= (to as number)),
      };
    }
    case 'date': {
      // toDateRange throws on the value of an unknown operator, which may not be a range.
      if (op !== 'between' && op !== 'notBetween') return {};
      const between = duringDays(value as FilterDateRange, (field as DateFilterField<string, []>).timeZone);
      return { between, notBetween: not(between) };
    }
    case 'enum': {
      const is = anyKey([value as string]);
      return { is, isNot: not(is) };
    }
    case 'multiEnum': {
      const keys = value as readonly string[];
      const isAnyOf = anyKey(keys);
      const isAllOf: Test = (cell) => {
        const cellKeys = toKeys(cell);
        return keys.every((key) => cellKeys.includes(key));
      };
      return { isAnyOf, isNoneOf: not(isAnyOf), isAllOf };
    }
    default:
      return {};
  }
}

/**
 * Filters rows by the rules of the built-in operators, without a table library. The returned function takes the
 * filters and gives a predicate for `Array.prototype.filter`; a row must pass every filter. Negative operators,
 * such as `isNot`, keep rows whose cell is empty. A filter whose value has the wrong type matches no rows.
 *
 * @experimental
 */
export function createRowFilter<
  const TFields extends readonly AnyFilterField[],
  TRow = unknown,
  const TAccessorKey extends TFields[number]['key'] = never,
>(
  options: RowFilterOptions<TFields, TRow, TAccessorKey>,
): (
  filters: readonly Filter<TFields>[],
) => <TItem extends TRow>(
  row: TItem & { readonly [TKey in MissingKey<TItem, Exclude<TFields[number]['key'], TAccessorKey>>]: unknown },
) => boolean {
  const { fields } = options;
  const accessors = options.accessors as Readonly<Record<string, ((row: unknown) => unknown) | undefined>> | undefined;
  const matchers = options.matchers as UntypedMatchers | undefined;

  const compile = (filter: UntypedFilter): Test => {
    const { field: key, op, value } = filter;
    const field = fields.find((candidate) => candidate.key === key);
    const code = field && validateFilter(filter, fields)?.code;
    // A value that only breaks a rule of the field, such as `min`, can still be compared.
    const isWrongType = code === 'invalid' || code === 'invalid-date' || (code === 'required' && value === undefined);
    const matcher = matchers?.[key]?.[op];
    const test = isWrongType
      ? undefined
      : matcher
        ? (cell: unknown) => matcher(cell, value)
        : field && builtInTests(field, filter)[op];
    if (!test) {
      if (isDev())
        console.error(
          `react-datakit: ${isWrongType ? 'invalid value' : 'no matcher'} for the filter "${key}.${op}", so it matches no rows.`,
        );
      return () => false;
    }
    const read = accessors?.[key] ?? ((row: unknown) => (row as Record<string, unknown>)[key]);
    return (row) => test(read(row));
  };

  return (filters) => {
    const tests = (filters as readonly UntypedFilter[]).map(compile);
    return (row) => tests.every((test) => test(row));
  };
}
