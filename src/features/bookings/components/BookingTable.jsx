import { Eye, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BookingStatusBadge } from './BookingStatusBadge';

export function BookingTable({ bookings, roomDomain, pagination }) {
  const columns = [
    { key: 'id', header: 'Booking ID', render: (value, booking) => <Link className="font-mono text-xs font-medium hover:text-primary" to={`/bookings/${booking.id}`}>{value}</Link> },
    { key: 'residentName', header: 'Applicant' },
    { key: 'residentPhone', header: 'Mobile' },
    { key: 'propertyId', header: 'Property', render: (value) => roomDomain.properties.find((item) => item.id === value)?.name ?? '—' },
    { key: 'buildingId', header: 'Building', render: (value) => roomDomain.buildings.find((item) => item.id === value)?.name ?? '—' },
    { key: 'roomId', header: 'Room', render: (value) => roomDomain.rooms.find((item) => item.id === value)?.number ?? '—' },
    { key: 'bedId', header: 'Bed', render: (value) => roomDomain.beds.find((item) => item.id === value)?.number ?? '—' },
    { key: 'bookingDate', header: 'Booking Date', render: (value) => formatDate(value) },
    { key: 'expectedCheckInDate', header: 'Expected Check-in', render: (value) => formatDate(value) },
    { key: 'expectedCheckOutDate', header: 'Expected Check-out', render: (value) => formatDate(value) },
    { key: 'monthlyRent', header: 'Monthly Rent', render: formatCurrency },
    { key: 'bookingAmount', header: 'Booking Amount', render: formatCurrency },
    { key: 'paymentStatus', header: 'Payment Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'status', header: 'Booking Status', render: (value) => <BookingStatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, booking) => <div className="flex"><Button aria-label={`View ${booking.id}`} asChild size="icon" variant="ghost"><Link to={`/bookings/${booking.id}`}><Eye /></Link></Button><Button aria-label={`Edit ${booking.id}`} asChild size="icon" variant="ghost"><Link to={`/bookings/${booking.id}/edit`}><Pencil /></Link></Button></div> },
  ];
  return <DataTable caption="Bookings" columns={columns} data={bookings} emptyState={{ title: 'No bookings found', description: 'Try changing the filters.' }} getRowId={(row) => row.id} pagination={pagination} />;
}
