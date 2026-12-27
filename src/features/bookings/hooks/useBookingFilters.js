import { useMemo, useState } from 'react';

export function useBookingFilters(bookings, roomDomain) {
  const [search, setSearch] = useState('');
  const [filters, setFiltersState] = useState({});
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const property = roomDomain.properties.find((item) => item.id === booking.propertyId);
      const room = roomDomain.rooms.find((item) => item.id === booking.roomId);
      const bed = roomDomain.beds.find((item) => item.id === booking.bedId);
      const haystack = [
        booking.id, booking.residentName, booking.residentPhone, booking.applicantEmail,
        property?.name, room?.number, bed?.number,
      ].filter(Boolean).join(' ').toLowerCase();
      return (
        (!query || haystack.includes(query)) &&
        Object.entries(filters).every(([key, value]) => {
          if (!value || value === 'all') return true;
          if (key === 'bookingFrom') return booking.bookingDate >= value;
          if (key === 'bookingTo') return booking.bookingDate <= value;
          if (key === 'checkInFrom') return booking.expectedCheckInDate >= value;
          if (key === 'checkInTo') return booking.expectedCheckInDate <= value;
          if (key === 'rentMin') return booking.monthlyRent >= Number(value);
          if (key === 'rentMax') return booking.monthlyRent <= Number(value);
          return String(booking[key] ?? '') === String(value);
        })
      );
    }).sort((a, b) => {
      if (sort === 'applicant') return a.residentName.localeCompare(b.residentName);
      if (sort === 'checkIn') return a.expectedCheckInDate.localeCompare(b.expectedCheckInDate);
      if (sort === 'rent') return b.monthlyRent - a.monthlyRent;
      return b.bookingDate.localeCompare(a.bookingDate);
    });
  }, [bookings, roomDomain, search, filters, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  return {
    search, setSearch: (value) => { setSearch(value); setPage(1); },
    filters, setFilter: (key, value) => { setFiltersState((current) => ({ ...current, [key]: value })); setPage(1); },
    clear: () => { setSearch(''); setFiltersState({}); setPage(1); },
    sort, setSort,
    pageSize, setPageSize: (value) => { setPageSize(value); setPage(1); },
    rows: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    filtered,
    pagination: { page: safePage, totalPages, totalItems: filtered.length, pageSize, onPageChange: setPage },
    options: {
      statuses: ['Enquiry', 'Pending', 'Reserved', 'Confirmed', 'Checked In', 'Cancelled', 'Expired', 'Waitlisted'],
      paymentStatuses: ['Unpaid', 'Partial', 'Partially Paid', 'Paid', 'Refunded'],
      genders: ['Male', 'Female', 'Other', 'Prefer Not to Say'],
      sources: ['Walk-in', 'Website', 'Phone Call', 'Phone', 'WhatsApp', 'Referral', 'Social Media', 'Other'],
      sorts: [
        { label: 'Newest booking', value: 'newest' },
        { label: 'Applicant A-Z', value: 'applicant' },
        { label: 'Next check-in', value: 'checkIn' },
        { label: 'Highest rent', value: 'rent' },
      ],
    },
  };
}
