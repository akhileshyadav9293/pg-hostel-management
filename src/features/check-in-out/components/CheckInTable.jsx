import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';

export function CheckInTable({ records, roomDomain, pagination }) {
  const columns = [
    { key: 'id', header: 'Check-in ID', render: (value, row) => <Link className="font-mono text-xs font-medium hover:text-primary" to={`/check-in-out/check-in/${row.id}`}>{value}</Link> },
    { key: 'residentName', header: 'Resident' },
    { key: 'residentId', header: 'Resident ID', render: (value) => roomDomain.residents.find((item) => item.id === value)?.residentId ?? value },
    { key: 'propertyId', header: 'Property', render: (value) => roomDomain.properties.find((item) => item.id === value)?.name ?? '—' },
    { key: 'buildingId', header: 'Building', render: (value) => roomDomain.buildings.find((item) => item.id === value)?.name ?? '—' },
    { key: 'roomId', header: 'Room', render: (value) => roomDomain.rooms.find((item) => item.id === value)?.number ?? '—' },
    { key: 'bedId', header: 'Bed', render: (value) => roomDomain.beds.find((item) => item.id === value)?.number ?? '—' },
    { key: 'bookingId', header: 'Booking ID', render: (value) => value || '—' },
    { key: 'checkInDate', header: 'Date / Time', render: (value, row) => `${formatDate(value)} · ${row.checkInTime}` },
    { key: 'identityVerified', header: 'Verification', render: (_, row) => <StatusBadge status={row.identityVerified && row.agreementSigned && row.paymentCleared ? 'Verified' : 'Pending'} /> },
    { key: 'welcomeKitIssued', header: 'Handover', render: (_, row) => <StatusBadge status={row.welcomeKitIssued ? 'Completed' : 'Pending'} /> },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <Button asChild aria-label={`View ${row.id}`} size="icon" variant="ghost"><Link to={`/check-in-out/check-in/${row.id}`}><Eye /></Link></Button> },
  ];
  return <DataTable caption="Check-ins" columns={columns} data={records} emptyState={{ title: 'No check-ins found', description: 'Try changing the filters.' }} getRowId={(row) => row.id} pagination={pagination} />;
}
