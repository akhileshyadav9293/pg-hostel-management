import { useMemo, useState } from 'react';

export function useOperationList(rows, roomDomain, dateKey) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ pageSize: '10' });
  const [sort, setSort] = useState('date');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return rows.filter((row) => {
      const room = roomDomain.rooms.find((item) => item.id === row.roomId);
      const bed = roomDomain.beds.find((item) => item.id === row.bedId);
      const property = roomDomain.properties.find((item) => item.id === row.propertyId);
      const verification = row.identityVerified && row.agreementSigned && row.paymentCleared ? 'Verified' : row.identityVerified ? 'Rejected' : 'Pending';
      const handover = row.welcomeKitIssued || row.inventoryReturned ? 'Complete' : 'Pending';
      return (
        (!query || [row.id, row.residentId, row.residentName, row.bookingId, property?.name, room?.number, bed?.number].filter(Boolean).join(' ').toLowerCase().includes(query)) &&
        (filters.propertyId === undefined || filters.propertyId === 'all' || row.propertyId === filters.propertyId) &&
        (filters.buildingId === undefined || filters.buildingId === 'all' || row.buildingId === filters.buildingId) &&
        (filters.status === undefined || filters.status === 'all' || row.status === filters.status) &&
        (filters.verification === undefined || filters.verification === 'all' || verification === filters.verification) &&
        (filters.handover === undefined || filters.handover === 'all' || handover === filters.handover) &&
        (!filters.from || row[dateKey] >= filters.from) &&
        (!filters.to || row[dateKey] <= filters.to)
      );
    }).sort((a, b) => sort === 'name' ? a.residentName.localeCompare(b.residentName) : String(b[dateKey]).localeCompare(String(a[dateKey])));
  }, [rows, roomDomain, search, filters, sort, dateKey]);
  const pageSize = Number(filters.pageSize || 10);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  return {
    search, setSearch: (value) => { setSearch(value); setPage(1); },
    filters,
    setFilter: (key, value) => { setFilters((current) => ({ ...current, [key]: value })); setPage(1); },
    clear: () => { setSearch(''); setFilters({ pageSize: '10' }); setPage(1); },
    sort, setSort,
    filtered,
    rows: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    pagination: { page: safePage, totalPages, totalItems: filtered.length, pageSize, onPageChange: setPage },
  };
}
