---
'react-datakit': patch
---

- MultiSelect: "… removed" is no longer announced again after the list opens and closes, when the option may already be selected again.
- FilterBar schema: `validateFilter` and `filtersToSearchParams` no longer throw on a value of the wrong type, such as a number in a text field or `null` in a date field. `validateFilter` returns an `invalid` issue, and `filtersToSearchParams` leaves the filter out. An enum key that isn't a string is now `invalid` instead of `unknown-item`.
- `createRowFilter` and `createTableFilters`: a filter with such a value, or with a date that doesn't exist, no longer throws. It matches no rows, and is reported in development.
