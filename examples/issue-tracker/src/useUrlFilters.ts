import { useCallback, useEffect, useState } from 'react';
import { filtersFromSearchParams, filtersToSearchParams } from 'react-datakit/filterbar/schema';
import { defaultFilters, fields, type IssueFilter } from './issues';

function read(): IssueFilter[] {
  const params = new URLSearchParams(window.location.search);
  return params.has('filter') ? filtersFromSearchParams(params, fields).filters : defaultFilters;
}

/** The filters in `?filter=`, kept in sync with the address bar. */
export function useUrlFilters(): [readonly IssueFilter[], (next: readonly IssueFilter[]) => void] {
  const [filters, setFilters] = useState<readonly IssueFilter[]>(read);

  useEffect(() => {
    const onPopState = () => {
      setFilters(read());
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const update = useCallback((next: readonly IssueFilter[]) => {
    setFilters(next);
    const params = filtersToSearchParams(next, fields, window.location.search);
    // replaceState keeps the other params (Storybook's id and viewMode) and adds no history entry.
    window.history.replaceState(null, '', `?${params.toString()}`);
  }, []);

  return [filters, update];
}
