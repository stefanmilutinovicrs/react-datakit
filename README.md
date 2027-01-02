<div align="center">

<a href="https://github.com/stefanmilutinovicrs/react-datakit/actions/workflows/ci.yml"><img src="https://github.com/stefanmilutinovicrs/react-datakit/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
<a href="https://www.npmjs.com/package/react-datakit"><img src="https://img.shields.io/npm/v/react-datakit.svg" alt="npm version" /></a>
<a href="https://bundlejs.com/?q=react-datakit&config=%7B%22esbuild%22%3A%7B%22external%22%3A%5B%22react%22%2C%22react-dom%22%5D%7D%7D"><img src="https://deno.bundlejs.com/?q=react-datakit&config={%22esbuild%22:{%22external%22:[%22react%22,%22react-dom%22]}}&badge=detailed" alt="Bundle size" /></a>
<a href="https://github.com/stefanmilutinovicrs/react-datakit/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/react-datakit.svg" alt="MIT license" /></a>
<a href="https://github.com/sponsors/stefanmilutinovicrs"><img src="https://img.shields.io/badge/sponsor-%E2%99%A5-ea4aaa" alt="Sponsor react-datakit on GitHub" /></a>

</div>

# react-datakit

A headless, accessible, Linear-style filter bar for React that keeps its filters in the URL, plus a combobox, multi-select, date range picker and sparkline, for admin panels and dashboards.

<img src="https://raw.githubusercontent.com/stefanmilutinovicrs/react-datakit/main/.github/assets/filterbar.gif" width="960" alt="The react-datakit filter bar above a table of issues: a Status filter is added and changed from “is” to “is not”, a Labels filter is added from the keyboard, the filters appear in the URL, and the theme switches between light and dark." />

- Searchable selects and date ranges built for thousands of records
- Keyboard and screen reader support following the WAI-ARIA Authoring Practices
- Filters your rows, in a plain array or in TanStack Table 8 and 9
- Headless hooks plus an optional theme that your CSS always overrides
- Takes its colors from shadcn/ui, Radix Themes, MUI or Ant Design, or is styled with Tailwind classes: see [Integrations](https://stefanmilutinovicrs.github.io/react-datakit/?path=/docs/integrations-overview--docs)
- Typed with generics, SSR-safe, React as the only dependency

## Demo

An [issue tracker](https://stefanmilutinovicrs.github.io/react-datakit/?path=/docs/demo--docs) built from all five components: filters kept in the URL, a table with sparklines, and an edit panel with a combobox and a multi-select. Its source in [`examples/issue-tracker`](https://github.com/stefanmilutinovicrs/react-datakit/tree/main/examples/issue-tracker) is a standalone Vite app that imports the package from npm.

<a href="https://stefanmilutinovicrs.github.io/react-datakit/?path=/docs/demo--docs">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/stefanmilutinovicrs/react-datakit/main/src/demo/screenshots/demo-dark.png" />
    <img src="https://raw.githubusercontent.com/stefanmilutinovicrs/react-datakit/main/src/demo/screenshots/demo-light.png" width="740" alt="The issue tracker demo: three filter chips (Status is not Done, Labels is any of frontend and a11y, Points is at most 5) above a table of 15 of 40 issues with status, priority, assignee, labels, points, created date, and sparklines of activity and comments over 14 days, and below it an edit panel with an Assignee combobox and a Labels multi-select." />
  </picture>
</a>

### <a href="https://stefanmilutinovicrs.github.io/react-datakit/">Read the docs →</a>

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/issue-tracker"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the issue tracker example in StackBlitz" /></a>
<a href="https://codesandbox.io/p/devbox/github/stefanmilutinovicrs/react-datakit/tree/main/examples/issue-tracker"><img src="https://assets.codesandbox.io/github/button-edit-lime.svg" height="32" alt="Open the issue tracker example in CodeSandbox" /></a>

## Components

| Component       | What it solves                                    | Status       |
| --------------- | ------------------------------------------------- | ------------ |
| FilterBar       | Linear/Notion-style filters, serialized to a URL  | experimental |
| Combobox        | Pick one value from a long, searchable list       | experimental |
| MultiSelect     | Pick several values, shown as removable chips     | experimental |
| DateRangePicker | Pick a period for dashboards, with presets        | experimental |
| Sparkline       | Tiny pure-SVG chart for table cells and KPI cards | experimental |

Experimental components may change their API in minor versions before 1.0. Check the [release notes](https://github.com/stefanmilutinovicrs/react-datakit/releases) when you upgrade.

## Quick start

```sh
npm install react-datakit
```

Works with React 18 and 19. The types need TypeScript 5.4 or later.

```tsx
import { useState } from 'react';
import { Combobox } from 'react-datakit/combobox';
import 'react-datakit/styles.css'; // optional default theme

interface User {
  id: number;
  name: string;
}

const users: User[] = [
  { id: 1, name: 'Ana Petrović' },
  { id: 2, name: 'Bojan Jović' },
  { id: 3, name: 'Elena Kim' },
];

// Stands in for your API: answers after 300 ms and stops when the search is superseded.
function searchUsers(query: string, signal: AbortSignal): Promise<User[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      resolve(users.filter((user) => user.name.toLowerCase().includes(query.toLowerCase())));
    }, 300);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export function AssigneePicker() {
  const [assignee, setAssignee] = useState<User | null>(null);

  return (
    <Combobox
      loadOptions={(query, { signal }) => searchUsers(query, signal)}
      itemToString={(user) => user?.name ?? ''}
      itemToKey={(user) => user.id}
      value={assignee}
      onChange={setAssignee}
    >
      <Combobox.Label>Assignee</Combobox.Label>
      <Combobox.Input placeholder="Search people…" />
      <Combobox.Popup>
        <Combobox.List>{(user: User) => <Combobox.Option item={user}>{user.name}</Combobox.Option>}</Combobox.List>
        <Combobox.Empty>No people found</Combobox.Empty>
        <Combobox.Loading>Searching…</Combobox.Loading>
        <Combobox.Error>
          {({ retry }) => (
            <button type="button" onClick={retry}>
              Try again
            </button>
          )}
        </Combobox.Error>
      </Combobox.Popup>
    </Combobox>
  );
}
```

`loadOptions` is debounced, aborted when a newer query starts and cached per query. For a short static list, pass `items` instead; it is filtered locally.

The cache only knows the query. When `loadOptions` also depends on other state, such as a selected country, put that state in the component's `key`, or the options of the previous country are shown again:

```tsx
<Combobox key={country} loadOptions={(query, { signal }) => searchCities(country, query, signal)} /* … */>
```

A new `key` starts the component over, so a value you don't control yourself is cleared too. `MultiSelect` works the same way.

### Option groups

`groupBy` puts options under headings, with `items` or `loadOptions`. Groups keep the order in which they first appear, and empty ones disappear while filtering:

```tsx
<Combobox items={owners} groupBy={(owner) => owner.kind} itemToString={(o) => o?.name ?? ''} itemToKey={(o) => o.id}>
  <Combobox.Label>Owner</Combobox.Label>
  <Combobox.Input />
  <Combobox.Popup>
    <Combobox.List
      groupLabel={(group) => <Combobox.GroupLabel>{`${group.key} (${group.items.length})`}</Combobox.GroupLabel>}
    >
      {(owner: Owner) => <Combobox.Option item={owner}>{owner.name}</Combobox.Option>}
    </Combobox.List>
  </Combobox.Popup>
</Combobox>
```

`groupLabel` is optional; without it the heading shows the group key. Screen readers announce the group of the highlighted option.

### FilterBar

FilterBar shows filters as chips of field, operator and value, like the filter bars of issue trackers. Its value is a plain array that goes into the URL and comes back out of it, on the server too.

Declare the fields in a module without `"use client"`, so the server and the client can both import it. They come from `react-datakit/filterbar/schema`, which has no React and no `"use client"`:

```ts
// app/issues/fields.ts
import { dateField, enumField, multiEnumField, numberField, textField } from 'react-datakit/filterbar/schema';
import type { Filter } from 'react-datakit/filterbar/schema';

export const fields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({
    key: 'status',
    label: 'Status',
    items: statuses,
    itemToKey: (s) => s.id,
    itemToString: (s) => s?.name ?? '',
  }),
  multiEnumField({
    key: 'owner',
    label: 'Owner',
    group: 'People',
    items: users,
    itemToKey: (u) => u.id,
    itemToString: (u) => u?.name ?? '',
  }),
  numberField({ key: 'estimate', label: 'Estimate', integer: true, min: 0 }),
  dateField({ key: 'created', label: 'Created', timeZone: 'Europe/Belgrade' }),
];
export type IssueFilter = Filter<typeof fields>;
```

A server component reads the filters from the URL and queries with them. Entries it can't read (an unknown field, an invalid value) are left out and listed in `errors`; it never throws:

```tsx
// app/issues/page.tsx
import { filtersFromSearchParams } from 'react-datakit/filterbar/schema';
import { fields } from './fields';
import { IssueFilters } from './IssueFilters';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { filters } = filtersFromSearchParams(await searchParams, fields);
  const issues = await getIssues(filters);
  return (
    <>
      <IssueFilters />
      <IssueList issues={issues} />
    </>
  );
}
```

The bar lives in a client file and writes each change back to the URL, keeping the other parameters:

```tsx
// app/issues/IssueFilters.tsx
'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { FilterBar } from 'react-datakit/filterbar';
import { filtersFromSearchParams, filtersToSearchParams } from 'react-datakit/filterbar/schema';
import { fields } from './fields';

export function IssueFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const value = useMemo(() => filtersFromSearchParams(params, fields).filters, [params]);
  return (
    <FilterBar
      fields={fields}
      value={value}
      onChange={(next) => router.replace(`${pathname}?${filtersToSearchParams(next, fields, params)}`)}
    />
  );
}
```

Use `router.push` instead of `router.replace` when each change should be a step in the browser history.

The URL has one `filter` parameter per filter, as `field.op.value`: `?filter=status.is.open&filter=owner.isAnyOf.ana,bojan&filter=estimate.between.1..5&filter=created.between.2026-03-01..2026-03-14`. Field and operator keys are the contract, so labels can change and translations don't change links; `aliases` keeps an old key working after a rename. Dates are calendar days, so a link means the same days in every time zone; `toDateRange(value, timeZone)` gives the instants for a query. A day that a time zone skipped, such as December 30, 2011 in Samoa, has none, so it matches nothing there.

- **Keyboard**: the bar is one Tab stop. Arrows move between the operator, value and remove segments, Delete removes a chip, Enter opens the operator menu or the value editor. In the value editor of a new filter, Alt+ArrowUp (Option+Up on macOS) opens its operator menu while nothing is typed; once there is text, the key moves the caret as usual.
- **Operators**: each type has built-in operators (`textOperators`, `numberOperators`, …). Pass `operators` on a field to pick, translate or add some, e.g. `{ key: 'isEmpty', label: 'is empty', arity: 'none' }`.
- **Numbers**: the number editor takes a comma or a dot as the decimal separator, so `1,5` and `1.5` are the same, and no thousands separators. Text that could have one is an error, never a guess: `1,000`, `12,345,678` and `1 000` in every locale, and `1.000` in a locale that groups digits with a dot, such as German. Elsewhere `1.000` is 1. This makes `1,125` an error too, because it looks the same as a thousand; write it with one more zero, `1,1250`.
- **Custom types**: any object of the `FilterField` shape, with an editor in `editors={{ myType: MyEditor }}`. The built-in editors are exported, so you can wrap or replace them.
- **Invalid filters**: filters from storage or an API can have a value of the wrong type. `validateFilter` returns an issue for it and never throws on one with the built-in fields, so check such filters before you pass them to the bar. `filtersToSearchParams` leaves them out.
- **Texts**: field and operator labels come from the fields. "Select…", "Clear", "Add filter…" and "No matching fields" are the defaults of `FilterBar.Value`, `Clear` and `Add`, so you change them by rendering those parts with your own children. Screen reader texts (the toolbar name, chip names, announcements) come from `labels`. Month names, weekdays, dates and numbers follow `locale`.
- **Not translatable yet**: these texts of the built-in editors are always in English. To change them, pass your own editor for that type in `editors`.
  - "Apply" in the text, number and multi-enum editors, and "No options" in the enum editors
  - the built-in error messages, such as "Enter a value" (messages from your own `validate` are shown as you write them)
  - in the date editor, the presets ("Today", "Last 7 days", "Last 30 days", "This month", "Last month"), "Custom", and the names of the "Previous month" and "Next month" buttons

#### Filter your rows

`createRowFilter` applies the filters to a plain array. It knows every built-in operator, has no React, and also runs on the server:

```ts
// app/issues/issues.ts
import { createRowFilter } from 'react-datakit/filterbar/match';
import { dateField, enumField, textField, textOperators, type Filter } from 'react-datakit/filterbar/schema';

export interface Issue {
  id: number;
  title: string;
  status: 'open' | 'done';
  assignee: { name: string } | null;
  createdAt: string;
}

const statuses = [
  { id: 'open', name: 'Open' },
  { id: 'done', name: 'Done' },
];

export const fields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({
    key: 'status',
    label: 'Status',
    items: statuses,
    itemToKey: (s) => s.id,
    itemToString: (s) => s?.name ?? '',
  }),
  textField({
    key: 'assignee',
    label: 'Assignee',
    operators: [...textOperators, { key: 'isEmpty', label: 'is empty', arity: 'none' }],
  }),
  dateField({ key: 'created', label: 'Created', timeZone: 'Europe/Belgrade' }),
];
export type IssueFilter = Filter<typeof fields>;

export const matchers = {
  assignee: { isEmpty: (cell: unknown) => cell == null },
};

const rowFilter = createRowFilter({
  fields,
  accessors: {
    assignee: (issue: Issue) => issue.assignee?.name,
    created: (issue: Issue) => issue.createdAt,
  },
  matchers,
});

export function filterIssues(issues: Issue[], filters: readonly IssueFilter[]) {
  return issues.filter(rowFilter(filters));
}
```

- **Accessors**: a field reads the property of the row with the same key. Add an accessor when the cell is somewhere else. For `enumField` and `multiEnumField` it returns item keys, not items.
- **Matchers**: an operator or a field type of your own needs a matcher, by field key and operator key. It gets the cell and the value of the filter.
- **Empty cells**: negative operators, such as `isNot` and `notContains`, keep rows whose cell is empty. In SQL, `<>` leaves out rows with `NULL`, so a query needs `OR … IS NULL` to give the same rows.
- **Dates**: set `timeZone` on date fields. Without it, the days start and end in the time zone of the browser or the server that runs the filter, so the same link can give different rows.
- **Wrong values**: a filter whose value has the wrong type, or is a date that doesn't exist, matches no rows, also with a negative operator. It is reported in development.

#### TanStack Table

`createTableFilters` connects the bar to [TanStack Table](https://tanstack.com/table). It uses the same rules and `matchers` as `createRowFilter`. [`examples/shadcn-table`](https://github.com/stefanmilutinovicrs/react-datakit/tree/main/examples/shadcn-table) is a full app with sorting, paging and hidden columns. This is version 9, with the fields from above:

```tsx
// app/issues/IssueTable.tsx
'use client';

import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useState } from 'react';
import { FilterBar } from 'react-datakit/filterbar';
import { createTableFilters } from 'react-datakit/filterbar/tanstack';
import { fields, matchers, type Issue, type IssueFilter } from './issues';

const { filterFn, toColumnFilters } = createTableFilters({
  fields,
  matchers,
  columnIds: { created: 'createdAt' },
});

const features = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  filteredRowModel: createFilteredRowModel(),
});

const helper = createColumnHelper<typeof features, Issue>();
const columns = helper.columns([
  helper.accessor('title', { header: 'Title' }),
  helper.accessor((issue) => issue.assignee?.name, { id: 'assignee', header: 'Assignee' }),
  helper.accessor('createdAt', { header: 'Created' }),
  helper.accessor('status', { header: 'Status' }),
]);

export function IssueTable({ issues }: { issues: Issue[] }) {
  const [filters, setFilters] = useState<readonly IssueFilter[]>([]);
  const table = useTable({
    features,
    columns,
    data: issues,
    defaultColumn: { filterFn },
    initialState: { columnVisibility: { status: false } },
    state: { columnFilters: toColumnFilters(filters) },
  });

  return (
    <>
      <FilterBar fields={fields} value={filters} onChange={setFilters} />
      <table>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id}>
                  <table.FlexRender header={header} />
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
```

In version 8, the same example needs these changes:

- **Hook**: `useReactTable` replaces `useTable`.
- **Features**: there is no `tableFeatures`. Remove `features` and the imports it uses, and pass `getCoreRowModel` and `getFilteredRowModel` to the hook instead.
- **Columns**: `createColumnHelper` takes only the row type, and the columns are a plain array, without `helper.columns`.
- **Rendering**: the `flexRender` function replaces `<table.FlexRender>`.

```tsx
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from '@tanstack/react-table';

const helper = createColumnHelper<Issue>();
const columns = [
  // the same columns
];

const table = useReactTable({
  getCoreRowModel: getCoreRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  // the same options, without `features`
});

<th key={header.id}>{flexRender(header.column.columnDef.header, header.getContext())}</th>;
<td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>;
```

- **Columns**: every field needs a column with the same id. If the ids differ, map them in `columnIds`, by field key.
- **Missing column**: `[Table] Column with id 'status' does not exist.` in the console during development means that a field has no column. The table then ignores the filters of that field and shows too many rows.
- **Hidden column**: for a field that is only filtered, add a column and hide it with `columnVisibility`, like `status` above.
- **Filters from the URL**: parse them in `useMemo`, as `IssueFilters` does above. A new array on every render makes the table filter again and go back to the first page.
- **Direction**: the bar drives the table, not the other way round. Change the filters through the state of the bar. `column.setFilterValue` and `table.setColumnFilters` change neither the bar nor the rows.
- **Filtering on the server**: you don't need `createTableFilters`. Query with the filters, as `page.tsx` does above, and pass the result to the table as `data`, without `columnFilteringFeature` and `columnFilters`. If the server also splits the rows into pages, go back to the first page when the filters change.

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/shadcn-table"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the shadcn/ui Data Table example in StackBlitz" /></a>

### Sparkline

Sparkline is a small chart in plain SVG, with no chart library, for table cells and KPI cards. It renders the same markup on the server and in the browser: no measuring, no `ResizeObserver`, no ids. The viewBox stretches to whatever size CSS gives it, and lines and markers keep their width.

```tsx
import { Sparkline } from 'react-datakit/sparkline';

<Sparkline data={[12, 9, 21, 18]} label="Revenue, last 4 weeks" locale="en-US" />;

<Sparkline data={days} itemToValue={(day) => day.total} label="Sign-ups" xScale="band" domain={{ max: 100 }}>
  <Sparkline.ReferenceLine value={100} />
  <Sparkline.Bars />
  <Sparkline.Marker at="max" />
</Sparkline>;
```

- **Parts**: `Line` (the default), `Area`, `Bars`, `Marker` and `ReferenceLine`, each a single `<path>`, drawn in the order you write them. Bars need `xScale="band"`, which gives each value its own slot and starts the axis at zero.
- **Data**: numbers, or any items with `itemToValue`. `null`, `undefined` and `NaN` are gaps that split the line. A value with gaps on both sides is a dot only as wide as the line, so mark it with `<Sparkline.Marker at={index} />`. A single value is a dot in the middle: mark it with `at="last"`. Without values the SVG is empty.
- **Markers**: `at` is `'min'`, `'max'`, `'first'`, `'last'` or an index; a min or max that occurs more than once marks the first.
- **Axis**: by default the y axis runs from the smallest to the largest value. `domain={{ min, max }}` sets either end, and values outside it are drawn at the edge. A `ReferenceLine` outside the axis is not drawn and warns in development, so include a target with `domain`.
- **Screen readers**: the SVG is an image named from `label` and a summary, such as "Revenue, last 4 weeks: up from 12 to 18, low 9, high 21". Numbers are formatted with `Intl.NumberFormat`, `locale` and `formatOptions`, and the words come from `labels`. Use `decorative` instead of `label` when the number next to it already says enough, as in a table with a total column. It has nothing focusable.
- **Server rendering**: pass `locale` when you render on the server. Without it, the server formats the numbers in its own default locale and the browser in the user's, so the accessible name differs and hydration fails.

### Next.js and server components

Every entry starts with `"use client"`, so you can import the components anywhere, including a server component. The parts need a file of their own with `'use client'`, though. A server component can't use dotted names such as `Combobox.Input` from a client module, and it can't pass functions such as `itemToString` or the render prop of `Combobox.List` to one. Put the component and its parts in a client file, and pass it the data from the server:

```tsx
// app/AssigneePicker.tsx
'use client';

import { Combobox } from 'react-datakit/combobox';

interface User {
  id: number;
  name: string;
}

export function AssigneePicker({ users }: { users: User[] }) {
  return (
    <Combobox items={users} itemToString={(user) => user?.name ?? ''} itemToKey={(user) => user.id}>
      <Combobox.Label>Assignee</Combobox.Label>
      <Combobox.Input placeholder="Search people…" />
      <Combobox.Popup>
        <Combobox.List>{(user: User) => <Combobox.Option item={user}>{user.name}</Combobox.Option>}</Combobox.List>
      </Combobox.Popup>
    </Combobox>
  );
}
```

`app/page.tsx` can then stay a server component that loads `users` and renders `<AssigneePicker users={users} />`. Import `react-datakit/styles.css` in `app/layout.tsx`.

A `Sparkline` with only the default line needs no client file: `<Sparkline data={trend} label="Errors" locale="en-US" />` takes no functions and no dotted names, so a server component can render it directly.

**Pass `locale` and `timeZone` when you render on the server.** Without them, the server formats dates and numbers with its own settings and the browser with the user's, so the texts differ and hydration fails:

```tsx
<DateRangePicker locale="en-US" timeZone="Europe/Belgrade" /* … */ />;

// FilterBar takes the locale, and each date field its time zone.
const fields = [dateField({ key: 'created', label: 'Created', timeZone: 'Europe/Belgrade' })];
<FilterBar fields={fields} locale="en-US" /* … */ />;
```

The dates on a FilterBar chip are plain calendar days, the same in every time zone. The field's `timeZone` decides which day is today in its calendar, and which rows match.

`react-datakit/filterbar/schema` is the one entry without `"use client"`: it has no React, so server code can call its functions, such as `filtersFromSearchParams`. The root entry `react-datakit` re-exports it, but as a client module, so server code imports the subpath.

## Theming

`react-datakit/styles.css` is an optional default theme. Every rule lives in `@layer datakit` and uses `:where()` selectors, so any CSS you write wins regardless of specificity or load order. It sets no font: components use your app's font, in weights 400 and 500.

### Light and dark

Components follow `prefers-color-scheme`. Set `data-dk-theme="light"` or `data-dk-theme="dark"` on any element to force a subtree; nested subtrees can differ. `data-dk-theme="inherit"` keeps the scheme around it; see [Theme tokens](#theme-tokens). The theme sets `color-scheme` on the components only, never on your page, and labels keep your page's text color.

If your app has no dark mode, force light on the whole page, or components turn dark on a dark OS:

```html
<body data-dk-theme="light">
  …
</body>
```

### Accent

One accent color marks every active state: focus, selected options, chips, the active preset and the date range. Pick a preset with `data-dk-accent` on any element: `indigo` (default), `teal`, `violet` or `blue`. Each has a lighter shade in dark mode, so text and focus rings keep WCAG AA contrast in both.

```html
<section data-dk-accent="teal">…</section>
```

Any other color works with `--dk-accent` on any element; it wins over a preset on the same element. White text on your color needs a 4.5:1 contrast; if it has less, set `--dk-on-accent` too.

```css
.billing {
  --dk-accent: #be185d;
  --dk-radius: 12px;
}
```

### Theme tokens

You set the inputs, `--dk-*`, on any element. The theme resolves them with the scheme and the accent into the outputs, `--dk-color-*` and `--dk-scheme`, which your own CSS reads. Outputs are read-only: components never read them, so setting one changes nothing.

| Input                 | Output                     | Default (light / dark)                | Used for                                                             |
| --------------------- | -------------------------- | ------------------------------------- | -------------------------------------------------------------------- |
| `--dk-accent`         | `--dk-color-accent`        | `#4f46e5` / `#6061ef`                 | selected checks, range ends                                          |
| `--dk-on-accent`      | `--dk-color-on-accent`     | `#ffffff`                             | text and checks on the accent                                        |
| `--dk-accent-subtle`  | `--dk-color-accent-subtle` | accent 12% over the surface           | chips, the range, the active preset, the glow around a focused field |
| `--dk-accent-text`    | `--dk-color-accent-text`   | accent 80% with text / 55% with white | text on `--dk-accent-subtle`                                         |
| `--dk-surface`        | `--dk-color-surface`       | `#ffffff` / `#18181b`                 | fields and popups                                                    |
| `--dk-muted`          | `--dk-color-muted`         | `#f4f4f5` / `#27272a`                 | highlighted option, hover                                            |
| `--dk-border`         | `--dk-color-border`        | `#e4e4e7` / `#2e2e33`                 | borders                                                              |
| `--dk-text`           | `--dk-color-text`          | `#18181b` / `#fafafa`                 | text in fields and popups                                            |
| `--dk-text-muted`     | `--dk-color-text-muted`    | `#6f6f78` / `#a1a1aa`                 | placeholders, secondary text, icons, checkbox outlines               |
| `--dk-background`     | `--dk-color-background`    | `#ffffff` / `#09090b`                 | your page behind the components; no part paints it                   |
| `--dk-ring`           | `--dk-color-ring`          | the accent                            | focus outline and the border of a focused field                      |
| `--dk-shadow`         | `--dk-color-shadow`        | black at 8% / 50%                     | popup shadows                                                        |
| `data-dk-theme`       | `--dk-scheme`              | `light` / `dark`                      | a value for `color-scheme`                                           |
| `--dk-radius`         |                            | `8px`                                 | fields; popups add 2px up to 12px, options take 2px off up to 8px    |
| `--dk-control-height` |                            | `36px` × density                      | minimum field height; chips and FilterBar buttons follow it          |
| `--dk-font-size`      |                            | `inherit`                             | font size of every part                                              |

Outputs are resolved on `:root`, on every element with `data-dk-theme` or `data-dk-accent`, and on every part, and inherited below. Each part resolves the inputs itself, so components follow the nearest `data-dk-theme` and any input set on a subtree. Outputs read outside components only change where they are resolved again: if you set an input on your own element, add `data-dk-theme="inherit"` to it. That keeps the scheme and the accent around it and re-resolves the outputs there.

Your app can use the same colors as the components:

```css
.app {
  color-scheme: var(--dk-scheme);
  background: var(--dk-color-background);
  color: var(--dk-color-text);
}

.sidebar {
  border-inline-end: 1px solid var(--dk-color-border);
}
```

```html
<aside class="sidebar" data-dk-theme="inherit" style="--dk-surface: #fafaf9">…</aside>
```

The theme doesn't use `light-dark()`, so it also works when your build transpiles that function for older browsers (Next.js and Vite do by default).

To change a color in both schemes, give a pair, e.g. `--dk-surface: light-dark(#fff, #0b0b0f)`. If your build transpiles `light-dark()`, set the dark value in a `[data-dk-theme='dark']` or `prefers-color-scheme: dark` rule instead. `--dk-accent-subtle`, `--dk-accent-text` and `--dk-ring` are computed from the accent wherever it is set; setting them replaces the computed value.

**Deprecated:** inside a component, for example in an option's content, `var(--dk-surface)` and the other color inputs still give the resolved color, as in 0.4.0. Read `--dk-color-surface` and the other outputs instead; the inputs stop resolving there in 1.0.0.

### Component variables

These inputs change one size or one value and are read where it is used, with the default below as the fallback. Set them on any element; they apply to every component inside it. `--dk-popup-*` applies to every popup: the Combobox and MultiSelect lists, the DateRangePicker popover and the FilterBar menus and editor.

| Variable                         | Default                                  | Used for                                                         |
| -------------------------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| `--dk-popup-z-index`             | `10`                                     | the stacking order of popups; raise it above your app's overlays |
| `--dk-popup-offset`              | `6px`                                    | the space between a field and its popup                          |
| `--dk-popup-radius`              | `--dk-radius` + 2px, up to 12px          | popup corners                                                    |
| `--dk-list-max-height`           | `18rem`; `14rem` in the FilterBar editor | the height at which an option list scrolls                       |
| `--dk-field-min-width`           | `16rem`                                  | the minimum width of a Combobox, MultiSelect and DateRangePicker |
| `--dk-daterangepicker-day-size`  | `2.25rem` × density                      | the width of a day; its height is 8/9 of it                      |
| `--dk-daterangepicker-month-gap` | `24px` × density                         | the space between months                                         |
| `--dk-filterbar-value-max-width` | `16rem`                                  | the width at which a chip's value is cut with an ellipsis        |
| `--dk-filterbar-editor-width`    | `18rem`                                  | the width of the value editor                                    |
| `--dk-sparkline-stroke-width`    | `1.5px`                                  | the line                                                         |
| `--dk-sparkline-area-opacity`    | `0.15`                                   | the area under the line                                          |
| `--dk-sparkline-marker-size`     | `5px`                                    | the diameter of a marker                                         |

### Density

`--dk-density` is a unitless factor, `1` by default. It multiplies vertical padding, gaps, the control height, chip height and day size, but not font sizes, borders, radius or icons. It inherits, so it works on any subtree; around `0.85` is compact and `1.15` comfortable.

```css
.data-table-toolbar {
  --dk-density: 0.85;
}
```

A size set explicitly, such as `--dk-control-height` or `--dk-daterangepicker-day-size`, wins over the density.

### Parts and state

- Parts are targeted by `[data-dk-part]` and state by data attributes such as `data-state`, `data-highlighted`, `data-selected`, `data-disabled` and `data-loading`.
- Combobox: the optional `Combobox.Control` wraps the input, and the theme draws a search icon and a chevron on it. `Combobox.Count` shows the number of results.
- MultiSelect chips: `data-expanded` is set on the Control and Chips while focus is in the component, `data-overflow` on chips that don't fit, and `--dk-chips-visible-width` on Chips holds the width up to the last chip that fits, for a `max-width` that cuts there.
- DateRangePicker: every part has a `data-dk-part`, including each weekday header (`daterangepicker-weekday`). Calendar rows have only a role; select them with `[data-dk-part='daterangepicker-grid'] > [role='row']`. `data-custom` is set on Presets while the value matches no preset. On narrow screens the months stack; pass `numberOfMonths={1}` to show one month instead.
- DateRangePicker trigger: by default it shows `DateRangePicker.Value`. To add your own content, render `Value` yourself. The button's name is the label plus `Value`, so mark anything else as decorative:

  ```tsx
  <DateRangePicker.Trigger>
    <DateRangePicker.Value placeholder="Pick a period" />
    <ChevronIcon aria-hidden />
  </DateRangePicker.Trigger>
  ```

- Sparkline: the SVG has `data-trend` (`up`, `down` or `flat`) and `data-empty`, and each `Marker` has `data-at`. Marks are drawn in `currentColor`, which the theme sets to the accent, so `color` on the sparkline recolors it. The default size is 6em by 1.5em; set `width` and `height` in CSS to stretch it. A marker is a dot drawn by a round line cap, so its `stroke-width` is its diameter.

### Use with Tailwind

There is no plugin or preset: Tailwind v4 already has a variant for every state attribute. Leave out `styles.css` and put classes on the parts:

```tsx
import { Combobox } from 'react-datakit/combobox';

interface User {
  id: number;
  name: string;
}

export function AssigneePicker({ users }: { users: User[] }) {
  return (
    <Combobox
      items={users}
      itemToString={(user) => user?.name ?? ''}
      itemToKey={(user) => user.id}
      className="relative flex w-64 flex-col gap-1.5 text-sm"
    >
      <Combobox.Label className="font-medium">Assignee</Combobox.Label>
      <Combobox.Input
        placeholder="Search people…"
        className="h-9 rounded-lg border border-gray-300 px-3 placeholder:text-gray-500 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600/40"
      />
      <Combobox.Popup className="absolute inset-x-0 top-full z-10 mt-1.5 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
        <Combobox.List className="max-h-64">
          {(user: User) => (
            <Combobox.Option
              item={user}
              className="flex items-center rounded-md px-2 data-highlighted:bg-gray-100 data-selected:font-medium data-selected:text-blue-700"
            >
              {user.name}
            </Combobox.Option>
          )}
        </Combobox.List>
        <Combobox.Empty className="px-2 py-1.5 text-gray-600">No people found</Combobox.Empty>
      </Combobox.Popup>
    </Combobox>
  );
}
```

- **On and off states** are attributes without a value: `data-highlighted:`, `data-selected:`, `data-disabled:`, `data-in-range:`, `data-expanded:`. Combine them with `not-`, as in `data-range-start:not-data-range-end:`.
- **States with a value** go in brackets: `data-[state=open]:`, `data-[trend=down]:`, `data-[arity=range]:`.
- **Your own content in a part**, such as a check icon, reads the part's state through `group`: `group` on the option, `group-data-selected:visible` on the icon.
- **`className` as a function** gets the same state: `className={({ selected }) => (selected ? 'font-medium' : undefined)}`.
- **Parts that FilterBar renders itself**, inside its value editors and the calendar of a date field, take no `className`. Style them from `FilterBar.Editor` and `FilterBar.Chip` by part name: `**:data-[dk-part=combobox-option]:px-2`.

Without the theme, these are yours to add. The [No styles](https://stefanmilutinovicrs.github.io/react-datakit/?path=/story/styling--no-styles) story shows what you start from, and [examples/tailwind](https://github.com/stefanmilutinovicrs/react-datakit/tree/main/examples/tailwind) has all of it, for every component, in light and dark:

| What                          | Classes to start with                                                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popups that stay on screen    | `fixed [position-anchor:--field] [position-area:bottom_span-right] [position-try-fallbacks:flip-block]` on the popup, `[anchor-name:--field]` on the field |
| The height of an option list  | `max-h-64` on `List`; the height of an option is its `optionHeight` prop                                                                                   |
| The calendar grid             | `*:grid *:grid-cols-7` on `Grid`, whose children are the weeks                                                                                             |
| The range                     | `data-in-range:`, `data-range-start:` and `data-range-end:` on `Day`                                                                                       |
| MultiSelect chips on one line | `flex min-w-0 max-w-(--dk-chips-visible-width) overflow-hidden` on `Chips`, `flex-none` on `Chip`                                                          |
| Sparkline paint               | `fill-none stroke-current` on `Line` and `Marker`, `fill-current` on `Area` and `Bars`                                                                     |
| Forced colors                 | `forced-colors:data-highlighted:outline-2`, because backgrounds disappear there                                                                            |

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/tailwind"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the Tailwind CSS example in StackBlitz" /></a>

#### Tailwind with the theme

To keep the theme and use its colors in your own classes, import both and give the outputs a name in Tailwind:

```css
@layer theme, base, datakit, components, utilities;
@import 'tailwindcss';
@import 'react-datakit/styles.css';

@theme inline {
  --color-dk-accent: var(--dk-color-accent);
  --color-dk-on-accent: var(--dk-color-on-accent);
  --color-dk-background: var(--dk-color-background);
  --color-dk-surface: var(--dk-color-surface);
  --color-dk-muted: var(--dk-color-muted);
  --color-dk-border: var(--dk-color-border);
  --color-dk-ring: var(--dk-color-ring);
  --color-dk-text: var(--dk-color-text);
  --color-dk-text-muted: var(--dk-color-text-muted);
}
```

`bg-dk-surface text-dk-text` on your own elements then follows the scheme, the accent and the nearest `data-dk-theme`. It needs `inline`; a plain `@theme` would resolve the colors once, on `:root`.

Keep the order of the layers. `datakit` comes after `base`, or Tailwind's reset removes the borders and padding of the components, and before `utilities`, or classes in `className` lose to the theme.

### Use with shadcn/ui

`react-datakit/bridges/shadcn.css` gives the components your shadcn/ui colors and radius, in light and dark. Import it with the theme in your main CSS file, after Tailwind, and declare the layer order first:

```css
@layer theme, base, datakit, datakit-bridge, components, utilities;
@import 'tailwindcss';
@import 'react-datakit/styles.css';
@import 'react-datakit/bridges/shadcn.css';
```

The two files work in either order. CSS outside a layer still wins over both, and so do Tailwind utilities in `className`.

[`examples/shadcn-table`](https://github.com/stefanmilutinovicrs/react-datakit/tree/main/examples/shadcn-table) has a FilterBar over shadcn's Data Table.

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/shadcn-table"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the shadcn/ui Data Table example in StackBlitz" /></a>

| Input             | shadcn variable                                            |
| ----------------- | ---------------------------------------------------------- |
| `--dk-background` | `--background`                                             |
| `--dk-surface`    | `--popover`                                                |
| `--dk-text`       | `--popover-foreground`                                     |
| `--dk-text-muted` | `--muted-foreground`, mixed with 3% `--popover-foreground` |
| `--dk-muted`      | `--accent`                                                 |
| `--dk-border`     | `--border`                                                 |
| `--dk-accent`     | `--primary`                                                |
| `--dk-on-accent`  | `--primary-foreground`                                     |
| `--dk-ring`       | `--ring`, mixed with 11% `--popover-foreground`            |
| `--dk-radius`     | `calc(var(--radius) - 2px)`                                |

- The page is light, and `.dark` on `<html>` or on any element inside it switches to dark. The OS setting is ignored, as in shadcn/ui.
- The variables are read on `:root` and `.dark`. If you change one on another element, set the input from the table there instead, for example `--dk-accent`.
- `--ring` and `--muted-foreground` are shifted slightly toward `--popover-foreground`, because shadcn's default light values have less contrast in these components than WCAG AA asks for. For shadcn's exact values, add:

  ```css
  :root,
  .dark {
    --dk-ring: var(--ring);
    --dk-text-muted: var(--muted-foreground);
  }
  ```

Older shadcn/ui projects (Tailwind v3) keep bare HSL components in the variables, such as `--primary: 222.2 47.4% 11.2%`, which aren't colors on their own. Keep the bridge for the radius and `.dark`, and wrap the colors yourself, outside any layer:

```css
:root,
.dark {
  --dk-background: hsl(var(--background));
  --dk-surface: hsl(var(--popover));
  --dk-text: hsl(var(--popover-foreground));
  --dk-text-muted: color-mix(in oklab, hsl(var(--muted-foreground)), hsl(var(--popover-foreground)) 3%);
  --dk-muted: hsl(var(--accent));
  --dk-border: hsl(var(--border));
  --dk-accent: hsl(var(--primary));
  --dk-on-accent: hsl(var(--primary-foreground));
  --dk-ring: color-mix(in oklab, hsl(var(--ring)), hsl(var(--popover-foreground)) 11%);
}
```

#### Escape in a dialog

shadcn/ui's `Dialog` is built on Radix, which handles Escape before the components can. Without this handler, Escape closes the dialog together with an open popup. With it, Escape first closes the popup, then clears the input if it has text, and then closes the dialog:

```tsx
<DialogContent
  onEscapeKeyDown={(event) => {
    const input = event.target as HTMLInputElement;
    const clears = input.matches('[data-dk-part$="-input"]') && input.value !== '';
    if (clears || document.querySelector('[data-dk-part][data-state="open"]')) event.preventDefault();
  }}
>
```

It works the same on Radix's own `Dialog.Content`. Dialogs that aren't built on Radix, such as MUI's, Ant Design's and the native `<dialog>`, don't need it.

### Use with Radix Themes

`react-datakit/bridges/radix.css` gives the components the colors, radius and scaling of your [Radix Themes](https://www.radix-ui.com/themes) `<Theme>`, in light and dark. Import it with the other styles:

```css
@import '@radix-ui/themes/styles.css';
@import 'react-datakit/styles.css';
@import 'react-datakit/bridges/radix.css';
```

The order doesn't matter, and CSS outside a layer still wins over the theme and the bridge.

| Input                 | Radix Themes variable                                               |
| --------------------- | ------------------------------------------------------------------- |
| `--dk-background`     | `--color-background`                                                |
| `--dk-surface`        | `--color-panel-solid`                                               |
| `--dk-text`           | `--gray-12`                                                         |
| `--dk-text-muted`     | `--gray-11`                                                         |
| `--dk-muted`          | `--gray-a3`                                                         |
| `--dk-border`         | `--gray-a6`                                                         |
| `--dk-accent`         | `--accent-9`, or `--accent-11` for most accents in light, see below |
| `--dk-on-accent`      | `--accent-contrast`, white or `--gray-1`, see below                 |
| `--dk-accent-subtle`  | `--accent-a3`                                                       |
| `--dk-accent-text`    | `--accent-11`, mixed with 10–12% `--gray-12` in light               |
| `--dk-ring`           | `--focus-8`, mixed with `--gray-12`: 25–29% in light, 14% in dark   |
| `--dk-radius`         | `--radius-2`                                                        |
| `--dk-control-height` | `--space-6`                                                         |

- In a Radix `Dialog`, Escape needs [a small handler](#escape-in-a-dialog) to close only an open popup.
- The components follow the nearest `<Theme>`, also a nested one with another `appearance`, `accentColor` or `grayColor`, and a Radix component around them with its own `color`. Render them inside a `<Theme>`; outside one they keep the default theme.
- A `<Theme>` is light unless its `appearance` or a `.dark` class around it says otherwise. The OS setting is ignored, as in Radix Themes.
- In light, every accent except `indigo`, `iris`, `violet`, `purple` and `plum` uses `--accent-11` with white text, because its `--accent-9` has less contrast on white, or with the text on it, than WCAG AA asks for. In dark, the same accents, except `gray`, keep `--accent-9` with `--gray-1` text; the others and `gray` keep white text and are 2–9% lighter there. For Radix's exact accent, add:

  ```css
  [data-accent-color] {
    --dk-accent: var(--accent-9);
    --dk-on-accent: var(--accent-contrast);
  }
  ```

- To change another input, set it on `.radix-themes`, not on `:root`, because every `<Theme>` sets it again.

### Use with MUI

`react-datakit/bridges/mui.css` gives the components the colors and radius of your [MUI](https://mui.com/material-ui/) theme, in light and dark. It reads MUI's [CSS theme variables](https://mui.com/material-ui/customization/css-theme-variables/overview/), so turn them on:

```tsx
import { createTheme } from '@mui/material/styles';
import 'react-datakit/styles.css';
import 'react-datakit/bridges/mui.css';

const theme = createTheme({ cssVariables: true, colorSchemes: { dark: true } });
```

The order of the imports doesn't matter, and CSS outside a layer still wins over the theme and the bridge.

| Input             | MUI variable                         |
| ----------------- | ------------------------------------ |
| `--dk-background` | `--mui-palette-background-default`   |
| `--dk-surface`    | `--mui-palette-background-paper`     |
| `--dk-text`       | `--mui-palette-text-primary`         |
| `--dk-text-muted` | `--mui-palette-text-secondary`       |
| `--dk-muted`      | `--mui-palette-action-hover`         |
| `--dk-border`     | `--mui-palette-divider`              |
| `--dk-accent`     | `--mui-palette-primary-main`         |
| `--dk-on-accent`  | `--mui-palette-primary-contrastText` |
| `--dk-radius`     | `--mui-shape-borderRadius`           |

- The components follow MUI's color scheme with any `colorSchemeSelector`. A theme without a dark scheme stays light, also when the OS is dark.
- An element inside the page can have its own scheme with the `class`, `data` and `data-mui-color-scheme` selectors.
- The variables need MUI's default `mui` prefix. With another `cssVarPrefix`, set the inputs from the table yourself.
- With the `media` selector, read `--dk-scheme` on `<body>` or inside it, not on `<html>`. It needs container style queries (Chrome 111, Safari 18, Firefox 151); in older browsers it stays `light`, while the colors are still right.

Render props put MUI's own elements inside a part. Spread our props last, so `role="option"` wins over the `menuitem` role of `MenuItem`, and render the list as a `MenuList`, which `MenuItem` needs around it:

```tsx
<Combobox.Input render={({ ref, ...props }) => <InputBase inputRef={ref} slotProps={{ input: props }} />} />
<Combobox.List render={({ ref, ...props }) => <MenuList ref={ref} component="div" {...props} />}>
  {(person: Person) => (
    <Combobox.Option
      item={person}
      render={({ ref, ...props }) => <MenuItem ref={ref} component="div" tabIndex={-1} {...props} />}
    >
      {person.name}
    </Combobox.Option>
  )}
</Combobox.List>
```

[examples/mui](https://github.com/stefanmilutinovicrs/react-datakit/tree/main/examples/mui) has all of this in one app.

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/mui"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the MUI example in StackBlitz" /></a>

Without CSS variables, leave out the bridge and set the inputs from `useTheme()`. Render this once inside your `ThemeProvider`:

```tsx
import GlobalStyles from '@mui/material/GlobalStyles';
import { useTheme } from '@mui/material/styles';
import { useEffect } from 'react';

function DatakitTheme() {
  const { palette, shape } = useTheme();
  const { borderRadius } = shape;

  useEffect(() => {
    document.documentElement.dataset.dkTheme = palette.mode;
  }, [palette.mode]);

  return (
    <GlobalStyles
      styles={{
        ':root': {
          '--dk-background': palette.background.default,
          '--dk-surface': palette.background.paper,
          '--dk-text': palette.text.primary,
          '--dk-text-muted': palette.text.secondary,
          '--dk-muted': palette.action.hover,
          '--dk-border': palette.divider,
          '--dk-accent': palette.primary.main,
          '--dk-on-accent': palette.primary.contrastText,
          '--dk-radius': typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
        },
      }}
    />
  );
}
```

### Use with Ant Design

[Ant Design](https://ant.design/) puts its CSS variables on its own components, under a class it generates, so there is no bridge file to import. Read the tokens with `theme.useToken()` and set the inputs on a wrapper element instead:

```tsx
import { theme } from 'antd';
import type { CSSProperties, ReactNode } from 'react';

export function DatakitTheme({ dark, children }: { dark: boolean; children: ReactNode }) {
  const { token } = theme.useToken();
  const style = {
    '--dk-background': token.colorBgLayout,
    '--dk-surface': token.colorBgElevated,
    '--dk-text': token.colorText,
    '--dk-text-muted': token.colorTextSecondary,
    '--dk-muted': `color-mix(in srgb, ${token.controlItemBgHover} ${dark ? 75 : 100}%, transparent)`,
    '--dk-border': token.colorBorder,
    '--dk-accent': `color-mix(in oklab, ${token.colorPrimary}, ${token.colorTextBase} 6%)`,
    '--dk-on-accent': token.colorTextLightSolid,
    '--dk-radius': `${token.borderRadius}px`,
    '--dk-control-height': `${token.controlHeight}px`,
  } as CSSProperties;

  return (
    <div data-dk-theme={dark ? 'dark' : 'light'} style={style}>
      {children}
    </div>
  );
}
```

Render it inside your `ConfigProvider`, and pass `dark` from the state that picks the algorithm:

```tsx
<ConfigProvider theme={{ algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm }}>
  <DatakitTheme dark={dark}>…</DatakitTheme>
</ConfigProvider>
```

- A `Modal` or `Drawer` renders at the end of `<body>`, outside the wrapper. Put another `DatakitTheme` around its content. Popups then open above it, and Escape closes only the popup, without a handler.
- Under a nested `ConfigProvider` with its own theme, add a `DatakitTheme` too.
- `colorPrimary` is mixed with 6% `colorTextBase`, and the hover color is 25% more transparent in dark, because antd's default colors have less contrast in these components than WCAG AA asks for. For antd's exact colors, use `token.colorPrimary` and `token.controlItemBgHover`.
- Check the contrast of your own `colorPrimary`, above all in dark: antd darkens it there, and a color like `#722ed1` ends up too dark for borders and check marks. A higher percentage in `--dk-accent` makes it lighter.

[examples/antd](https://github.com/stefanmilutinovicrs/react-datakit/tree/main/examples/antd) has all of this in one app.

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/antd"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the Ant Design example in StackBlitz" /></a>

### Without the theme

If you style everything yourself, for example [with Tailwind](#use-with-tailwind), leave out `styles.css`. The [No styles](https://stefanmilutinovicrs.github.io/react-datakit/?path=/story/styling--no-styles) story shows what you start from: every component with its behavior and ARIA but no layout. Popups render in place without positioning, the calendar grid has no columns and the sparkline marks have no paint, so those are yours to add. Style the parts with `className` or `[data-dk-part]` and their state data attributes.

## Get involved

- We welcome issues and pull requests!
- Ask questions in [GitHub Discussions](https://github.com/stefanmilutinovicrs/react-datakit/discussions)
- See [CONTRIBUTING.md](https://github.com/stefanmilutinovicrs/react-datakit/blob/main/CONTRIBUTING.md) for setup instructions

## Support the project

react-datakit is free and MIT licensed. If it saves you or your team time, you can [sponsor its development on GitHub](https://github.com/sponsors/stefanmilutinovicrs).

## License

[MIT](https://github.com/stefanmilutinovicrs/react-datakit/blob/main/LICENSE)
