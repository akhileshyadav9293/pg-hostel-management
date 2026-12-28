import { Eye, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { ContactActions } from '@/components/common/ContactActions';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { formatResidentDate } from '../utils/residentHelpers';
import { ResidentAvatar } from './ResidentAvatar';
import { ResidentStatusBadge } from './ResidentStatusBadge';

export function ResidentTable({ residents, roomDomain, pagination }) {
  const columns = [
    { key: 'photo', header: 'Resident', render: (_, resident) => <div className="flex min-w-56 items-center gap-3"><ResidentAvatar resident={resident} size="sm" /><div><Link className="font-medium hover:text-primary" to={`/residents/${resident.id}`}>{resident.fullName}</Link><p className="font-mono text-[10px] text-muted-foreground">{resident.residentId}</p></div></div> },
    { key: 'mobile', header: 'Mobile', render: (value, resident) => <div className="flex items-center gap-2"><span>{value}</span><ContactActions compact message={`Hello ${resident.fullName}, this is HPM management.`} name={resident.fullName} phone={resident.whatsappNumber || value} /></div> },
    { key: 'email', header: 'Email' },
    { key: 'propertyId', header: 'Property', render: (value) => roomDomain.properties.find((item) => item.id === value)?.name ?? '—' },
    { key: 'buildingId', header: 'Building', render: (value) => roomDomain.buildings.find((item) => item.id === value)?.name ?? '—' },
    { key: 'roomId', header: 'Room', render: (value) => roomDomain.rooms.find((item) => item.id === value)?.number ?? '—' },
    { key: 'bedId', header: 'Bed', render: (value) => roomDomain.beds.find((item) => item.id === value)?.number ?? '—' },
    { key: 'checkInDate', header: 'Check-in', render: formatResidentDate },
    { key: 'monthlyRent', header: 'Monthly Rent', render: formatCurrency },
    { key: 'status', header: 'Status', render: (value) => <ResidentStatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, resident) => <div className="flex"><Button aria-label={`View ${resident.fullName}`} asChild size="icon" variant="ghost"><Link to={`/residents/${resident.id}`}><Eye /></Link></Button><Button aria-label={`Edit ${resident.fullName}`} asChild size="icon" variant="ghost"><Link to={`/residents/${resident.id}/edit`}><Pencil /></Link></Button></div> },
  ];
  return <DataTable caption="Residents" columns={columns} data={residents} emptyState={{ title: 'No residents found', description: 'Try changing the filters.' }} getRowId={(row) => row.id} pagination={pagination} />;
}
