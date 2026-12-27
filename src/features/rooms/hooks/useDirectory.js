import { useMemo, useState } from 'react';

export function useDirectory(rows, pageSize = 6) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows
      .filter((row) => Object.entries(filters).every(([key, value]) => value === 'all' || !value || String(row[key]) === value))
      .filter((row) => !query || Object.values(row).some((value) => typeof value === 'string' && value.toLowerCase().includes(query)))
      .sort((a, b) => {
        if (sort === 'occupancy') return (b.occupancyRate ?? 0) - (a.occupancyRate ?? 0);
        if (sort === 'newest') return String(b.createdAt).localeCompare(String(a.createdAt));
        return String(a.name ?? a.number ?? '').localeCompare(String(b.name ?? b.number ?? ''));
      });
  }, [rows, search, filters, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  return {
    search,
    setSearch(value) { setSearch(value); setPage(1); },
    filters,
    setFilter(key, value) { setFilters((current) => ({ ...current, [key]: value })); setPage(1); },
    clear() { setSearch(''); setFilters({}); setPage(1); },
    sort,
    setSort,
    rows: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    filtered,
    pagination: { page: safePage, totalPages, totalItems: filtered.length, pageSize, onPageChange: setPage },
  };
}
