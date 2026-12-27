import { useMemo, useState } from 'react';

export function usePaymentFilters(payments) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ propertyId: 'all', buildingId: 'all', collectedBy: 'all', category: 'all', method: 'all', status: 'all', from: '', to: '', min: '', max: '', sort: 'paymentDate-desc' });
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    const rows = payments.filter((payment) => {
      const textMatch = !query || [payment.id, payment.receiptNumber, payment.residentName, payment.residentCode, payment.mobile, payment.transactionReference].some((value) => String(value ?? '').toLowerCase().includes(query));
      return textMatch
        && (filters.propertyId === 'all' || payment.propertyId === filters.propertyId)
        && (filters.buildingId === 'all' || payment.buildingId === filters.buildingId)
        && (filters.collectedBy === 'all' || payment.collectedBy === filters.collectedBy)
        && (filters.category === 'all' || payment.category === filters.category)
        && (filters.method === 'all' || payment.paymentMethod === filters.method)
        && (filters.status === 'all' || payment.status === filters.status)
        && (!filters.from || payment.paymentDate >= filters.from)
        && (!filters.to || payment.paymentDate <= filters.to)
        && (!filters.min || payment.amount >= Number(filters.min))
        && (!filters.max || payment.amount <= Number(filters.max));
    });
    const [field, direction] = filters.sort.split('-');
    return rows.sort((a, b) => {
      const result = field === 'amount' ? Number(a.amount) - Number(b.amount) : String(a[field]).localeCompare(String(b[field]));
      return direction === 'asc' ? result : -result;
    });
  }, [payments, search, filters]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const setFilter = (key, value) => { setPage(1); setFilters((current) => ({ ...current, [key]: value })); };
  return {
    rows: filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    filtered,
    filters,
    search,
    setSearch: (value) => { setPage(1); setSearch(value); },
    setFilter,
    clear: () => { setSearch(''); setFilters({ propertyId: 'all', buildingId: 'all', collectedBy: 'all', category: 'all', method: 'all', status: 'all', from: '', to: '', min: '', max: '', sort: 'paymentDate-desc' }); setPage(1); },
    pagination: { page: currentPage, totalPages, pageSize, totalItems: filtered.length, onPageChange: setPage },
  };
}
