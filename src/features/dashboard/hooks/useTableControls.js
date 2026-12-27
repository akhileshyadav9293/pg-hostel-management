import { useMemo, useState } from 'react';

export function useTableControls({ rows, searchKeys, filterKey, pageSize }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [pageState, setPageState] = useState({ page: 1, rows: null });

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return rows.filter(
      (row) =>
        (filter === 'all' || row[filterKey] === filter) &&
        (!query || searchKeys.some((key) => String(row[key]).toLowerCase().includes(query))),
    );
  }, [rows, search, filter, filterKey, searchKeys]);

  // Any change to the result set returns the table to its first page.
  const page = pageState.rows === filteredRows ? pageState.page : 1;
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));

  return {
    search,
    setSearch,
    filter,
    setFilter,
    pageRows: filteredRows.slice((page - 1) * pageSize, page * pageSize),
    pagination: {
      page,
      pageSize,
      totalPages,
      totalItems: filteredRows.length,
      onPageChange: (nextPage) => setPageState({ page: nextPage, rows: filteredRows }),
    },
  };
}
