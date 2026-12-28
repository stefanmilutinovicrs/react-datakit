---
'react-datakit': minor
---

New `react-datakit/filterbar/tanstack`: `createTableFilters({ fields })` connects the FilterBar to TanStack Table 8 and 9. It gives a `filterFn` for the columns and `toColumnFilters`, which turns the filters into the table's `columnFilters` state, also with several filters of one field. It uses the rules, `matchers` and types of `createRowFilter`, and adds no dependency on TanStack Table.
