import {
  columnFilteringFeature,
  columnVisibilityFeature,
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
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from 'lucide-react';
import { FilterBar } from 'react-datakit/filterbar';
import { createTableFilters } from 'react-datakit/filterbar/tanstack';
import { Sparkline } from 'react-datakit/sparkline';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fields, nameOf, type Account } from './accounts';
import { useUrlFilters } from './useUrlFilters';

const { filterFn, toColumnFilters } = createTableFilters({ fields });

const features = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: { text: sortFn_text },
});

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const days = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

const helper = createColumnHelper<typeof features, Account>();
const columns = helper.columns([
  helper.accessor('name', { header: 'Account', sortFn: 'text', enableHiding: false }),
  helper.accessor('status', { header: 'Status', sortFn: 'text', cell: (cell) => nameOf(cell.getValue()) }),
  helper.accessor('plan', { header: 'Plan', sortFn: 'text', cell: (cell) => nameOf(cell.getValue()) }),
  helper.accessor('owner', {
    header: 'Owner',
    sortFn: 'text',
    sortUndefined: 'last',
    cell: (cell) => nameOf(cell.getValue()),
  }),
  helper.accessor('renews', {
    header: 'Renews',
    sortFn: 'text',
    cell: (cell) => days.format(new Date(cell.getValue())),
  }),
  helper.accessor((account) => account.revenue.at(-1) ?? 0, {
    id: 'mrr',
    header: 'MRR',
    cell: (cell) => <span className="tabular-nums">{dollars.format(cell.getValue())}</span>,
  }),
  helper.accessor('revenue', {
    header: '12 months',
    enableSorting: false,
    cell: ({ row, getValue }) => (
      <Sparkline
        className="h-6 w-24"
        data={getValue()}
        label={`${row.original.name}, MRR over 12 months`}
        locale="en-US"
      />
    ),
  }),
]);

const sortIcons = { asc: ArrowUp, desc: ArrowDown, none: ArrowUpDown };
const ariaSort = { asc: 'ascending', desc: 'descending', none: undefined } as const;

export function AccountsTable({ data }: { data: Account[] }) {
  const [filters, setFilters] = useUrlFilters();
  const table = useTable({
    features,
    columns,
    data,
    defaultColumn: { filterFn },
    initialState: { columnVisibility: { plan: false }, pagination: { pageIndex: 0, pageSize: 8 } },
    state: { columnFilters: toColumnFilters(filters) },
  });
  const { rows } = table.getRowModel();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-2">
        <FilterBar
          className="min-w-0 flex-1 text-sm"
          fields={fields}
          value={filters}
          onChange={setFilters}
          locale="en-US"
        />
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="lg" />}>
            Columns <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(checked) => column.toggleVisibility(checked)}
                >
                  {String(column.columnDef.header)}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="overflow-hidden rounded-md border">
        <Table aria-label="Accounts">
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted() || 'none';
                  const SortIcon = sortIcons[sorted];
                  return (
                    <TableHead key={header.id} aria-sort={ariaSort[sorted]}>
                      {header.column.getCanSort() ? (
                        <Button variant="ghost" className="-ml-2.75" onClick={header.column.getToggleSortingHandler()}>
                          <table.FlexRender header={header} />
                          <SortIcon />
                        </Button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 sm:text-center">
                  No accounts match these filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <p role="status" className="mr-auto">
          {table.getFilteredRowModel().rows.length} of {data.length} accounts
        </p>
        <p>
          Page {table.state.pagination.pageIndex + 1} of {Math.max(table.getPageCount(), 1)}
        </p>
        <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
          Next
        </Button>
      </div>
    </div>
  );
}
