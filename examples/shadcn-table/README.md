# shadcn/ui Data Table example

<a href="https://stackblitz.com/github/stefanmilutinovicrs/react-datakit/tree/main/examples/shadcn-table"><img src="https://developer.stackblitz.com/img/open_in_stackblitz.svg" height="32" alt="Open the shadcn/ui Data Table example in StackBlitz" /></a>

An accounts table with [shadcn/ui](https://ui.shadcn.com/)'s [Data Table](https://ui.shadcn.com/docs/components/base/data-table) (Base UI) on [TanStack Table](https://tanstack.com/table) 9: sorting, paging, a "Columns" menu and sparklines, with a react-datakit `FilterBar` over it. The filters are kept in the URL, and `react-datakit/bridges/shadcn.css` gives the components the shadcn colors and radius, in light and dark.

It opens with three filters: two on MRR, and one on Plan, whose column is hidden.

- `src/AccountsTable.tsx` has the table. `createTableFilters` connects the bar to it.
- `src/accounts.ts` has the data and the filter fields.
- `src/useUrlFilters.ts` keeps the filters in the URL.
- `src/components/ui` has shadcn's own files, as `npx shadcn@latest add` writes them. `src/index.css` is shadcn's too, with three lines added: the layer order and the two react-datakit imports.

It needs Node.js 20.19+ or 22.12+, which Vite requires; `.nvmrc` has the version the repo uses.
