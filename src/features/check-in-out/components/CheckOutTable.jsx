import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';

export function CheckOutTable({ records, roomDomain, inspections, pagination }) {
  const columns = [
    { key: 'id', header: 'Check-out ID', render: (value, row) => <Link className="font-mono text-xs font-medium hover:text-primary" to={`/check-in-out/check-out/${row.id}`}>{value}</Link> },
    { key: 'residentName', header: 'Resident' },
    { key: 'propertyId', header: 'Property', render: (value) => roomDomain.properties.find((item) => item.id === value)?.name ?? '—' },
    { key: 'roomId', header: 'Room', render: (value) => roomDomain.rooms.find((item) => item.id === value)?.number ?? '—' },
    { key: 'bedId', header: 'Bed', render: (value) => roomDomain.beds.find((item) => item.id === value)?.number ?? '—' },
    { key: 'expectedCheckOutDate', header: 'Expected Date', render: (value) => formatDate(value) },
    { key: 'checkOutDate', header: 'Actual Date', render: (value) => formatDate(value) },
    { key: 'inspectionId', header: 'Inspection', render: (value) => <StatusBadge status={inspections.find((item) => item.id === value)?.status ?? 'Pending'} /> },
    { key: 'inventoryReturned', header: 'Settlement', render: (_, row) => <StatusBadge status={row.status === 'Completed' ? 'Completed' : row.inventoryReturned ? 'Settlement Pending' : 'Pending'} /> },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <Button aria-label={`View ${row.id}`} asChild size="icon" variant="ghost"><Link to={`/check-in-out/check-out/${row.id}`}><Eye /></Link></Button> },
  ];
  return <DataTable caption="Check-outs" columns={columns} data={records} emptyState={{ title: 'No check-outs found' }} getRowId={(row) => row.id} pagination={pagination} />;
}
