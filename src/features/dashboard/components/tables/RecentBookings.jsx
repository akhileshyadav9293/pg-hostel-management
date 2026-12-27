import { Eye } from 'lucide-react';
import { useState } from 'react';

import { CommonModal } from '@/components/common/CommonModal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';

import { BOOKING_STATUSES } from '../../constants/dashboardConstants';
import { formatCurrency } from '../../utils/formatters';
import { DashboardTable } from './DashboardTable';

const searchKeys = ['id', 'residentName', 'property', 'roomNumber'];

const filter = {
  key: 'status',
  label: 'Booking status',
  allLabel: 'All statuses',
  options: BOOKING_STATUSES,
};

const emptyState = {
  title: 'No bookings in this period',
  description: 'Choose a wider date range to see more bookings.',
};

const dataColumns = [
  { key: 'id', header: 'Booking ID', render: (value) => <span className="font-medium">{value}</span> },
  { key: 'residentName', header: 'Resident Name' },
  { key: 'property', header: 'Property' },
  { key: 'roomNumber', header: 'Room' },
  { key: 'bookingDate', header: 'Booking Date', render: (value) => formatDate(value) },
  { key: 'checkInDate', header: 'Check-in Date', render: (value) => formatDate(value) },
  { key: 'amount', header: 'Booking Amount', render: (value) => formatCurrency(value) },
  { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
];

export function RecentBookings({ bookings }) {
  const [selected, setSelected] = useState(null);

  const columns = [
    ...dataColumns,
    {
      key: 'action',
      header: 'Action',
      render: (_, booking) => (
        <Button
          aria-label={`View booking ${booking.id}`}
          onClick={() => setSelected(booking)}
          size="sm"
          variant="ghost"
        >
          <Eye aria-hidden="true" />
          View
        </Button>
      ),
    },
  ];

  return (
    <>
      <DashboardTable
        columns={columns}
        description="Bookings created in the selected period"
        emptyState={emptyState}
        filter={filter}
        rows={bookings}
        searchKeys={searchKeys}
        searchPlaceholder="Search ID, resident, property or room"
        title="Recent Bookings"
      />
      <CommonModal
        description={selected ? `${selected.residentName} · ${selected.property}` : ''}
        onOpenChange={(open) => !open && setSelected(null)}
        open={Boolean(selected)}
        title={selected ? `Booking ${selected.id}` : 'Booking'}
      >
        {selected ? (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {dataColumns.slice(3).map((column) => (
              <div key={column.key}>
                <dt className="text-xs text-muted-foreground">{column.header}</dt>
                <dd className="mt-1 font-medium">
                  {column.render ? column.render(selected[column.key]) : selected[column.key]}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </CommonModal>
    </>
  );
}
