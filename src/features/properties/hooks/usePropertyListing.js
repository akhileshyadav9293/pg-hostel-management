import { useEffect, useMemo, useState } from 'react';

import { PAGE_SIZES } from '../data/propertyConstants';
import { occupancy } from '../utils/propertyUtils';

const INITIAL_FILTERS = {
  search: '',
  type: 'all',
  city: 'all',
  status: 'all',
  sort: 'name',
};

export function usePropertyListing(properties) {
  const [view, setView] = useState('grid');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const cities = useMemo(
    () => [...new Set(properties.map((property) => property.city).filter(Boolean))].sort(),
    [properties],
  );

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const rows = properties.filter(
      (property) =>
        (!query ||
          property.name.toLowerCase().includes(query) ||
          property.code.toLowerCase().includes(query)) &&
        (filters.type === 'all' || property.type === filters.type) &&
        (filters.city === 'all' || property.city === filters.city) &&
        (filters.status === 'all' || property.status === filters.status),
    );

    return [...rows].sort((left, right) => {
      if (filters.sort === 'occupancy') {
        return occupancy(right).rate - occupancy(left).rate;
      }
      if (filters.sort === 'newest') {
        return new Date(right.createdAt) - new Date(left.createdAt);
      }
      if (filters.sort === 'oldest') {
        return new Date(left.createdAt) - new Date(right.createdAt);
      }
      return left.name.localeCompare(right.name);
    });
  }, [properties, filters]);

  useEffect(() => setPage(1), [filters, view]);

  const pageSize = PAGE_SIZES[view];
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  return {
    cities,
    filters,
    setFilter(key, value) {
      setFilters((current) => ({ ...current, [key]: value }));
    },
    clearFilters() {
      setFilters(INITIAL_FILTERS);
    },
    view,
    setView,
    filtered,
    pageItems: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    pagination: {
      page: safePage,
      totalPages,
      totalItems: filtered.length,
      pageSize,
      onPageChange: setPage,
    },
  };
}
