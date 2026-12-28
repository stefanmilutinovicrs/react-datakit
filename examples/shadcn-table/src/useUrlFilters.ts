import { useMemo, useState } from 'react';
import { filtersFromSearchParams, filtersToSearchParams } from 'react-datakit/filterbar/schema';
import { fields, startingFilters, type AccountFilter } from './accounts';

/** The filters in `?filter=`, or the starting filters when the URL has none. */
export function useUrlFilters() {
  const [search, setSearch] = useState(window.location.search);

  // A new array on every render would send the table back to its first page.
  const filters = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.has('filter') ? filtersFromSearchParams(params, fields).filters : startingFilters;
  }, [search]);

  function setFilters(next: readonly AccountFilter[]) {
    const params = filtersToSearchParams(next, fields, search);
    // Without it, a reload after Clear would bring the starting filters back.
    if (next.length === 0) params.set('filter', '');
    window.history.replaceState(null, '', `?${params}`);
    setSearch(window.location.search);
  }

  return [filters, setFilters] as const;
}
