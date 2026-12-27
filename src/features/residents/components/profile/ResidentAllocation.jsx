import { BedDouble } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatResidentDate } from '@/features/residents/utils/residentHelpers';

export function ResidentAllocation({ resident, roomDomain, onAssign, onChange }) {
  const allocation = roomDomain.allocations.find((item) => item.residentId === resident.id && item.status === 'Active');
  const lookup = (id, collection) => roomDomain[collection].find((item) => item.id === id);
  const bed = lookup(resident.bedId, 'beds');
  const values = [
    ['Property', lookup(resident.propertyId, 'properties')?.name],
    ['Building', lookup(resident.buildingId, 'buildings')?.name],
    ['Floor', lookup(resident.floorId, 'floors')?.name],
    ['Room', lookup(resident.roomId, 'rooms')?.number],
    ['Bed', bed?.number],
    ['Bed type', bed?.type],
    ['Monthly rent', formatCurrency(resident.monthlyRent ?? 0)],
    ['Security deposit', formatCurrency(resident.securityDeposit ?? 0)],
    ['Allocation date', formatResidentDate(allocation?.allocationDate)],
    ['Allocation status', allocation?.status ?? 'Not allocated'],
  ];
  return <Card className="p-5"><div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold"><BedDouble className="size-4 text-primary" />Room & Bed Details</h2><Button onClick={allocation ? onChange : onAssign} size="sm">{allocation ? 'Change Bed' : 'Assign Bed'}</Button></div><dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{values.map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value || '—'}</dd></div>)}</dl></Card>;
}
