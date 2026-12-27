import { useMemo, useState } from 'react';

import { GENDERS, OCCUPATIONS, RESIDENT_STATUSES } from '../utils/residentConstants';
import { maskIdentity } from '../utils/residentHelpers';

export function useResidentFilters(residents, roomDomain) {
  const [search, setSearch] = useState('');
  const [filters, setFiltersState] = useState({});
  const [sort, setSort] = useState('newest');
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const roomMap = new Map(roomDomain.rooms.map((room) => [room.id, room]));
  const bedMap = new Map(roomDomain.beds.map((bed) => [bed.id, bed]));

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return residents.filter((resident) => {
      const room = roomMap.get(resident.roomId);
      const bed = bedMap.get(resident.bedId);
      const searchable = [
        resident.fullName,
        resident.residentId,
        resident.mobile,
        resident.email,
        resident.aadhaarNumber,
        maskIdentity(resident.aadhaarNumber),
        room?.number,
        bed?.number,
        bed?.label,
      ].filter(Boolean).join(' ').toLowerCase();
      return (
        (!query || searchable.includes(query)) &&
        Object.entries(filters).every(([key, value]) => {
          if (!value || value === 'all') return true;
          if (key === 'checkInFrom') return !resident.checkInDate || resident.checkInDate >= value;
          if (key === 'checkInTo') return !resident.checkInDate || resident.checkInDate <= value;
          if (key === 'rentMin') return Number(resident.monthlyRent) >= Number(value);
          if (key === 'rentMax') return Number(resident.monthlyRent) <= Number(value);
          return String(resident[key] ?? '') === String(value);
        })
      );
    }).sort((a, b) => {
      if (sort === 'name') return a.fullName.localeCompare(b.fullName);
      if (sort === 'rent') return Number(b.monthlyRent) - Number(a.monthlyRent);
      if (sort === 'checkIn') return String(b.checkInDate).localeCompare(String(a.checkInDate));
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }, [residents, search, filters, sort, roomDomain]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  return {
    search,
    setSearch(value) { setSearch(value); setPage(1); },
    filters,
    setFilter(key, value) { setFiltersState((current) => ({ ...current, [key]: value })); setPage(1); },
    clear() { setSearch(''); setFiltersState({}); setPage(1); },
    sort,
    setSort,
    view,
    setView,
    pageSize,
    setPageSize(value) { setPageSize(value); setPage(1); },
    rows: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    filtered,
    pagination: { page: safePage, totalPages, totalItems: filtered.length, pageSize, onPageChange: setPage },
    options: {
      genders: GENDERS,
      statuses: RESIDENT_STATUSES,
      occupations: OCCUPATIONS,
      sorts: [
        { label: 'Newest first', value: 'newest' },
        { label: 'Name A to Z', value: 'name' },
        { label: 'Highest rent', value: 'rent' },
        { label: 'Recent check-in', value: 'checkIn' },
      ],
    },
  };
}
