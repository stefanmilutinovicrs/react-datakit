import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  FilterBar,
  dateField,
  enumField,
  enumOperators,
  filtersFromSearchParams,
  filtersToSearchParams,
  multiEnumField,
  numberField,
  textField,
  textOperators,
  type AnyFilterField,
  type Filter,
  type FilterEditorProps,
  type FilterField,
} from './index';
import { createRowFilter } from './match';
import { createTableFilters } from './tanstack';

const statuses = [
  { id: 'backlog', name: 'Backlog' },
  { id: 'open', name: 'Open' },
  { id: 'in-review', name: 'In review' },
  { id: 'done', name: 'Done' },
];
const priorities = [
  { id: 'urgent', name: 'Urgent' },
  { id: 'high', name: 'High' },
  { id: 'medium', name: 'Medium' },
  { id: 'low', name: 'Low' },
];
const people = [
  { id: 'ana', name: 'Ana Petrović', team: 'Design' },
  { id: 'bojan', name: 'Bojan Ilić', team: 'Platform' },
  { id: 'cvijeta', name: 'Cvijeta Marić', team: 'Platform' },
  { id: 'dragan', name: 'Dragan Jovanović', team: 'Growth' },
];
const labels = [
  { id: 'bug', name: 'bug', area: 'Fixes' },
  { id: 'regression', name: 'regression', area: 'Fixes' },
  { id: 'frontend', name: 'frontend', area: 'Area' },
  { id: 'backend', name: 'backend', area: 'Area' },
  { id: 'design', name: 'design', area: 'Area' },
];
const byName = { itemToString: (item: { name: string } | null) => item?.name ?? '' };

const fields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({ key: 'status', label: 'Status', group: 'Issue', items: statuses, itemToKey: (s) => s.id, ...byName }),
  enumField({
    key: 'priority',
    label: 'Priority',
    group: 'Issue',
    items: priorities,
    itemToKey: (p) => p.id,
    ...byName,
  }),
  enumField({
    key: 'owner',
    label: 'Owner',
    group: 'People',
    items: people,
    itemToKey: (p) => p.id,
    groupBy: (p) => p.team,
    ...byName,
  }),
  textField({ key: 'reporter', label: 'Reporter', group: 'People' }),
  numberField({ key: 'estimate', label: 'Estimate', group: 'Issue', integer: true, min: 0 }),
  dateField({ key: 'created', label: 'Created', group: 'Dates' }),
  dateField({ key: 'due', label: 'Due', group: 'Dates' }),
  multiEnumField({
    key: 'labels',
    label: 'Labels',
    group: 'Issue',
    items: labels,
    itemToKey: (l) => l.id,
    groupBy: (l) => l.area,
    ...byName,
  }),
];
type IssueFilter = Filter<typeof fields>;

const meta = {
  title: 'Components/FilterBar',
  tags: ['experimental'],
  parameters: {
    docs: {
      description: {
        component:
          'Filters as chips of field, operator and value. The bar is a toolbar with one Tab stop: arrows move between the segments of the chips, Clear and the picker; Delete or Backspace removes a chip. The operator is a menu button, the value opens a dialog with the editor of the field type. The value of the bar is a serialisable array that `react-datakit/filterbar/schema` writes to and reads from the URL.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ minHeight: 440, maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  render: () => <FilterBar fields={fields} defaultValue={[{ field: 'status', op: 'is', value: 'open' }]} />,
};

export const Controlled: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The value is the JSON below; `filtersToSearchParams` turns it into the query string an app puts in the URL, and `filtersFromSearchParams` reads it back.',
      },
    },
  },
  render: function ControlledStory() {
    const [value, setValue] = useState<readonly IssueFilter[]>(
      () => filtersFromSearchParams('filter=status.isNot.done&filter=owner.is.bojan', fields).filters,
    );
    const query = filtersToSearchParams(value, fields).toString();
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <FilterBar fields={fields} value={value} onChange={setValue} />
        <output style={{ fontFamily: 'monospace', fontSize: 13 }}>?{query}</output>
        <pre style={{ margin: 0, fontSize: 12 }}>{JSON.stringify(value, null, 2)}</pre>
      </div>
    );
  },
};

export const ManyChips: Story = {
  name: 'Edge case: many chips and long values',
  render: () => (
    <div style={{ width: 420 }}>
      <FilterBar
        fields={fields}
        defaultValue={[
          { field: 'status', op: 'isNot', value: 'done' },
          { field: 'priority', op: 'is', value: 'urgent' },
          { field: 'owner', op: 'is', value: 'dragan' },
          { field: 'title', op: 'contains', value: 'checkout fails when the address has two lines' },
          { field: 'reporter', op: 'is', value: 'support' },
        ]}
      />
    </div>
  ),
};

const validated = [
  textField({
    key: 'ticket',
    label: 'Ticket',
    maxLength: 12,
    validate: (value) => (/^[A-Z]+-\d+$/.test(value.trim()) ? null : 'Use a key like DK-42'),
  }),
];

export const Validation: Story = {
  name: 'Edge case: validation',
  parameters: {
    docs: {
      description: {
        story:
          'A value that fails `validate` keeps the editor open, marks the input invalid and shows the message; a click outside cancels it.',
      },
    },
  },
  render: () => <FilterBar fields={validated} />,
};

const withEmpty = [
  textField({
    key: 'description',
    label: 'Description',
    operators: [...textOperators, { key: 'isEmpty', label: 'is empty', arity: 'none' }],
  }),
  enumField({
    key: 'status',
    label: 'Status',
    items: statuses,
    itemToKey: (s) => s.id,
    operators: [...enumOperators, { key: 'isSet', label: 'is set', arity: 'none' }],
    ...byName,
  }),
];

export const CustomOperators: Story = {
  name: 'Edge case: operators without a value',
  render: () => <FilterBar fields={withEmpty} defaultValue={[{ field: 'description', op: 'isEmpty' }]} />,
};

function booleanField<const TKey extends string>(key: TKey, label: string) {
  return {
    key,
    label,
    type: 'boolean',
    operators: [{ key: 'is', label: 'is', arity: 'single' }] as const,
    format: (value: boolean) => (value ? 'Yes' : 'No'),
    serializeValue: (value: boolean) => (value ? '1' : '0'),
    parseValue: (text: string) => (text === '1' ? true : text === '0' ? false : undefined),
  } satisfies FilterField<TKey, 'boolean', boolean, readonly [{ key: 'is'; label: string; arity: 'single' }]>;
}

function BooleanEditor(props: FilterEditorProps<boolean>) {
  return (
    <div role="group" aria-label="Value" style={{ display: 'flex', gap: 8 }}>
      {[true, false].map((option) => (
        <button
          key={String(option)}
          type="button"
          aria-pressed={props.value === option}
          onClick={() => props.onCommit(option)}
        >
          {option ? 'Yes' : 'No'}
        </button>
      ))}
    </div>
  );
}

const withCustomType = [...fields, booleanField('blocked', 'Blocked')];

export const CustomType: Story = {
  name: 'Edge case: a custom field type',
  parameters: {
    docs: {
      description: {
        story:
          '`blocked` is a custom `boolean` type with its own editor, passed in `editors`. A custom type without an editor would be read-only and left out of the picker.',
      },
    },
  },
  render: () => (
    <FilterBar
      fields={withCustomType}
      editors={{ boolean: BooleanEditor }}
      defaultValue={[{ field: 'blocked', op: 'is', value: true }]}
    />
  ),
};

export const NumberRange: Story = {
  name: 'Edge case: number range and decimals',
  parameters: {
    docs: {
      description: {
        story:
          'Estimate takes whole numbers of 0 or more; `is between` edits both ends in one dialog. A comma or a dot is the decimal separator, so `1,5` and `1.5` are the same value.',
      },
    },
  },
  render: () => (
    <FilterBar
      fields={[...fields, numberField({ key: 'budget', label: 'Budget', group: 'Issue' })]}
      locale="de-DE"
      defaultValue={[
        { field: 'estimate', op: 'between', value: [2, 8] },
        { field: 'budget', op: 'gte', value: 1500.5 },
      ]}
    />
  ),
};

const auckland = dateField({ key: 'created', label: 'Created', timeZone: 'Pacific/Auckland' });
const utc = dateField({ key: 'created', label: 'Created', timeZone: 'UTC' });
const march = 'filter=created.between.2026-03-01..2026-03-14';

export const TimeZones: Story = {
  name: 'Edge case: time zones',
  parameters: {
    docs: {
      description: {
        story:
          'The same URL in a UTC field and a `Pacific/Auckland` field. The value is calendar days, so both show March 1–14; `toDateRange` gives each zone its own instants for a query. Picking "Today" writes today in the field’s zone.',
      },
    },
  },
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[utc, auckland].map((field) => (
        <div key={field.timeZone}>
          <p style={{ margin: '0 0 6px', fontSize: 13 }}>{field.timeZone}</p>
          <FilterBar fields={[field]} defaultValue={filtersFromSearchParams(march, [field]).filters} />
        </div>
      ))}
    </div>
  ),
};

export const UrlWithErrors: Story = {
  name: 'Edge case: a URL with unknown and invalid entries',
  render: function UrlStory() {
    const query =
      'filter=status.is.open&filter=priority.is.critical&filter=milestone.is.q3&filter=owner.equals.ana&filter=title';
    const { filters, errors } = useMemo(() => filtersFromSearchParams(query, fields), []);
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <FilterBar fields={fields} defaultValue={filters} />
        <output style={{ fontSize: 13 }}>
          Left out:
          <ul>
            {errors.map((error) => (
              <li key={error.entry}>
                <code>{error.entry}</code>: {error.reason}
                {error.message ? ` (${error.message})` : ''}
              </li>
            ))}
          </ul>
        </output>
      </div>
    );
  },
};

const serbianText = [
  { key: 'contains', label: 'sadrži', arity: 'single' },
  { key: 'notContains', label: 'ne sadrži', arity: 'single' },
  { key: 'is', label: 'je', arity: 'single' },
  { key: 'isNot', label: 'nije', arity: 'single' },
] as const;
const serbianEnum = [
  { key: 'is', label: 'je', arity: 'single' },
  { key: 'isNot', label: 'nije', arity: 'single' },
] as const;
const serbianFields: readonly AnyFilterField[] = [
  textField({ key: 'title', label: 'Naslov', operators: serbianText }),
  enumField({
    key: 'status',
    label: 'Status',
    group: 'Zadatak',
    items: [
      { id: 'open', name: 'Otvoren' },
      { id: 'done', name: 'Završen' },
    ],
    itemToKey: (s) => s.id,
    operators: serbianEnum,
    ...byName,
  }),
];

export const Localised: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Operator texts are data on the fields, so they are translated there; screen reader texts come from `labels`. The keys in the URL stay the same in every language.',
      },
    },
  },
  render: () => (
    <FilterBar
      fields={serbianFields}
      defaultValue={[{ field: 'status', op: 'is', value: 'open' }]}
      labels={{
        toolbar: 'Filteri',
        addFilter: 'Dodaj filter',
        resultCount: (count) => (count === 0 ? 'Nema rezultata' : `Rezultata: ${count}`),
        remove: (summary) => `Ukloni filter ${summary}`,
        added: (summary) => `Dodat filter: ${summary}`,
        updated: (summary) => `Promenjen filter: ${summary}`,
        removed: (summary) => `Uklonjen filter: ${summary}`,
        cleared: 'Svi filteri su uklonjeni',
      }}
    >
      <FilterBar.Chips />
      <FilterBar.OperatorMenu />
      <FilterBar.Editor />
      <FilterBar.Clear>Obriši</FilterBar.Clear>
      <FilterBar.Add />
    </FilterBar>
  ),
};

interface Issue {
  id: number;
  title: string;
  status: string;
  assignee: { name: string } | null;
  estimate: number | null;
  createdAt: string;
}

const [ana, bojan, cvijeta] = [{ name: 'Ana Petrović' }, { name: 'Bojan Ilić' }, { name: 'Cvijeta Marić' }];
const issues: Issue[] = [
  { id: 1, title: 'Checkout fails', status: 'open', assignee: ana, estimate: 5, createdAt: '2026-03-02' },
  { id: 2, title: 'Slow search', status: 'in-review', assignee: bojan, estimate: 3, createdAt: '2026-03-04' },
  { id: 3, title: 'Export to CSV', status: 'backlog', assignee: null, estimate: null, createdAt: '2026-03-05' },
  { id: 4, title: 'Broken avatar', status: 'done', assignee: cvijeta, estimate: 1, createdAt: '2026-03-09' },
  { id: 5, title: 'Search ignores accents', status: 'open', assignee: null, estimate: 2, createdAt: '2026-03-11' },
  { id: 6, title: 'Invite by email', status: 'backlog', assignee: ana, estimate: 8, createdAt: '2026-03-12' },
  { id: 7, title: 'Wrong currency', status: 'open', assignee: bojan, estimate: 3, createdAt: '2026-03-16' },
  { id: 8, title: 'Session expires early', status: 'done', assignee: ana, estimate: 5, createdAt: '2026-03-18' },
  { id: 9, title: 'Search in comments', status: 'open', assignee: cvijeta, estimate: 13, createdAt: '2026-03-20' },
  { id: 10, title: 'Print an invoice', status: 'backlog', assignee: null, estimate: null, createdAt: '2026-03-23' },
  { id: 11, title: 'Duplicate emails', status: 'in-review', assignee: bojan, estimate: 2, createdAt: '2026-03-25' },
  { id: 12, title: 'Empty state for search', status: 'open', assignee: ana, estimate: 1, createdAt: '2026-03-27' },
];

const rowFields = [
  textField({ key: 'title', label: 'Title' }),
  enumField({ key: 'status', label: 'Status', items: statuses, itemToKey: (s) => s.id, ...byName }),
  textField({
    key: 'assignee',
    label: 'Assignee',
    operators: [...textOperators, { key: 'isEmpty', label: 'is empty', arity: 'none' }],
  }),
  numberField({ key: 'estimate', label: 'Estimate', integer: true, min: 0 }),
  dateField({ key: 'created', label: 'Created', timeZone: 'Europe/Belgrade' }),
];
type RowFilter = Filter<typeof rowFields>;

const rowMatchers = { assignee: { isEmpty: (cell: unknown) => cell == null } };
const statusName = (id: string) => statuses.find((status) => status.id === id)?.name;

const cellStyle: CSSProperties = {
  padding: 8,
  borderTop: '1px solid var(--dk-color-border)',
  textAlign: 'start',
  whiteSpace: 'nowrap',
};

function IssueTable({ count, children }: { count: number; children: ReactNode }) {
  const captionId = useId();
  return (
    <>
      <p role="status" style={{ margin: 0 }}>
        {count} of {issues.length} issues
      </p>
      <div role="region" aria-labelledby={captionId} tabIndex={0} style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <caption id={captionId} style={{ padding: 8, fontWeight: 600, textAlign: 'start' }}>
            Issues
          </caption>
          {children}
        </table>
      </div>
    </>
  );
}

const rowFilter = createRowFilter({
  fields: rowFields,
  accessors: {
    assignee: (issue: Issue) => issue.assignee?.name,
    created: (issue: Issue) => issue.createdAt,
  },
  matchers: rowMatchers,
});

export const PlainTable: Story = {
  name: 'Filter rows: a plain table',
  parameters: {
    docs: {
      description: {
        story:
          '**Available from 0.7.0.** `createRowFilter` from `react-datakit/filterbar/match` filters a plain array. Assignee and Created are read through `accessors`, and the operator "is empty" has its own rule in `matchers`. Negative operators keep rows with an empty cell: "Assignee is not Ana Petrović" also shows issues without an assignee.',
      },
    },
  },
  render: function PlainTableStory() {
    const [filters, setFilters] = useState<readonly RowFilter[]>([{ field: 'assignee', op: 'isEmpty' }]);
    const rows = issues.filter(rowFilter(filters));
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}>
        <FilterBar fields={rowFields} value={filters} onChange={setFilters} />
        <IssueTable count={rows.length}>
          <thead>
            <tr>
              {['Title', 'Status', 'Assignee', 'Estimate', 'Created'].map((header) => (
                <th key={header} scope="col" style={cellStyle}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((issue) => (
              <tr key={issue.id}>
                <td style={cellStyle}>{issue.title}</td>
                <td style={cellStyle}>{statusName(issue.status)}</td>
                <td style={cellStyle}>{issue.assignee?.name}</td>
                <td style={cellStyle}>{issue.estimate}</td>
                <td style={cellStyle}>{issue.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </IssueTable>
      </div>
    );
  },
};

const tableFilters = createTableFilters({
  fields: rowFields,
  matchers: rowMatchers,
  columnIds: { created: 'createdAt' },
});

const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, Issue>();
const columns = helper.columns([
  helper.accessor('title', { header: 'Title', sortFn: sortFn_text }),
  helper.accessor('status', { header: 'Status', sortFn: sortFn_text, cell: (cell) => statusName(cell.getValue()) }),
  helper.accessor((issue) => issue.assignee?.name, {
    id: 'assignee',
    header: 'Assignee',
    sortFn: sortFn_text,
    sortUndefined: 'last',
  }),
  helper.accessor((issue) => issue.estimate ?? undefined, {
    id: 'estimate',
    header: 'Estimate',
    sortUndefined: 'last',
  }),
  helper.accessor('createdAt', { header: 'Created', sortFn: sortFn_text }),
]);

const sortButtonStyle: CSSProperties = {
  padding: 0,
  border: 0,
  background: 'none',
  color: 'inherit',
  font: 'inherit',
  cursor: 'pointer',
};
const ariaSort = { asc: 'ascending', desc: 'descending' } as const;

export const TanStackTable: Story = {
  name: 'Filter rows: TanStack Table',
  parameters: {
    docs: {
      description: {
        story:
          '**Available from 0.7.0.** `createTableFilters` from `react-datakit/filterbar/tanstack` connects the bar to TanStack Table 9, here with sorting and paging. The bar drives the table: its value becomes the `columnFilters` state. The Created field reads the column `createdAt` through `columnIds`. A change of the filters goes back to the first page.',
      },
    },
  },
  render: function TanStackTableStory() {
    const [filters, setFilters] = useState<readonly RowFilter[]>([{ field: 'status', op: 'isNot', value: 'done' }]);
    const table = useTable({
      features,
      columns,
      data: issues,
      defaultColumn: { filterFn: tableFilters.filterFn },
      initialState: { pagination: { pageIndex: 0, pageSize: 5 } },
      state: { columnFilters: tableFilters.toColumnFilters(filters) },
    });
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}>
        <FilterBar fields={rowFields} value={filters} onChange={setFilters} />
        <IssueTable count={table.getFilteredRowModel().rows.length}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} scope="col" aria-sort={sorted ? ariaSort[sorted] : undefined} style={cellStyle}>
                      <button type="button" style={sortButtonStyle} onClick={header.column.getToggleSortingHandler()}>
                        <table.FlexRender header={header} />
                        <span aria-hidden="true">{sorted ? (sorted === 'asc' ? ' ↑' : ' ↓') : ' ↕'}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} style={cellStyle}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </IssueTable>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => {
              table.previousPage();
            }}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => {
              table.nextPage();
            }}
          >
            Next
          </button>
          <span>
            Page {table.state.pagination.pageIndex + 1} of {Math.max(table.getPageCount(), 1)}
          </span>
        </div>
      </div>
    );
  },
};

const customTheme = { '--dk-accent': '#be185d', '--dk-radius': '999px' } as CSSProperties;

export const Themed: Story = {
  parameters: {
    docs: {
      description: {
        story: 'The default theme next to a subtree that sets only `--dk-accent` and `--dk-radius`.',
      },
    },
  },
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[undefined, customTheme].map((style, i) => (
        <div key={i} style={style}>
          <FilterBar
            fields={fields}
            defaultValue={[
              { field: 'status', op: 'is', value: 'open' },
              { field: 'owner', op: 'is', value: 'ana' },
            ]}
          />
        </div>
      ))}
    </div>
  ),
};
