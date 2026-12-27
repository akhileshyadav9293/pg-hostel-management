import { useMemo, useState } from 'react';

export function useInvoiceFilters(invoices) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ propertyId: 'all', status: 'all', month: '', sort: 'invoiceDate-desc' });
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = invoices.filter((invoice) => {
      const matchesSearch = !query || [invoice.id, invoice.invoiceNumber, invoice.residentName, invoice.residentId, invoice.mobile]
        .some((value) => String(value ?? '').toLowerCase().includes(query));
      return matchesSearch
        && (filters.propertyId === 'all' || invoice.propertyId === filters.propertyId)
        && (filters.status === 'all' || invoice.status === filters.status)
        && (!filters.month || invoice.periodStart.startsWith(filters.month));
    });
    const [field, direction] = filters.sort.split('-');
    return result.sort((a, b) => {
      const comparison = field === 'totalAmount'
        ? Number(a.totalAmount) - Number(b.totalAmount)
        : String(a[field]).localeCompare(String(b[field]));
      return direction === 'asc' ? comparison : -comparison;
    });
  }, [filters, invoices, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const setFilter = (key, value) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  };
  const clear = () => {
    setSearch('');
    setFilters({ propertyId: 'all', status: 'all', month: '', sort: 'invoiceDate-desc' });
    setPage(1);
  };
  return {
    filtered,
    rows,
    search,
    setSearch: (value) => { setPage(1); setSearch(value); },
    filters,
    setFilter,
    clear,
    pagination: { page: currentPage, totalPages, pageSize, totalItems: filtered.length, onPageChange: setPage },
  };
}
