import { ArrowLeft, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { AllocateBedDialog } from '../components/AllocateBedDialog';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function BedDetailsPage() {
  const { bedId } = useParams();
  const domain = useRoomDomain();
  const getBedById = useRoomManagementStore((state) => state.getBedById);
  const assignBed = useRoomManagementStore((state) => state.assignBed);
  const releaseBed = useRoomManagementStore((state) => state.releaseBed);
  const reserveBed = useRoomManagementStore((state) => state.reserveBed);
  const markBedForMaintenance = useRoomManagementStore((state) => state.markBedForMaintenance);
  const updateBedStatus = useRoomManagementStore((state) => state.updateBedStatus);
  const bed = getBedById(bedId);
  const [assigning, setAssigning] = useState(false);
  if (!bed) return <Navigate replace to="/404" />;
  const property = domain.propertyMap[bed.propertyId];
  const building = domain.buildingMap[bed.buildingId];
  const floor = domain.floorMap[bed.floorId];
  const room = domain.roomMap[bed.roomId];
  const act = (fn) => { const result = fn(bed.id); toast[result.ok ? 'success' : 'error'](result.ok ? 'Bed updated' : result.error); };
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary" to="/rooms-beds/beds"><ArrowLeft className="size-4" />Back to Beds</Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><div className="flex items-center gap-2"><h1 className="text-2xl font-semibold">Bed {bed.number}</h1><StatusBadge status={bed.status} /></div><p className="mt-1 font-mono text-xs text-muted-foreground">{bed.code}</p></div>
        <Button asChild variant="secondary"><Link to={`/rooms-beds/beds/${bed.id}/edit`}><Pencil />Edit Bed</Link></Button>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5"><h2 className="font-semibold">Bed Information</h2><dl className="mt-4 grid grid-cols-2 gap-4 text-sm">{[['Property', property?.name], ['Building', building?.name], ['Floor', floor?.name], ['Room', room?.number], ['Bed Type', bed.type], ['Monthly Rent', formatCurrency(Number(bed.monthlyRent) || 0)], ['Security Deposit', formatCurrency(Number(bed.securityDeposit) || 0)], ['Description', bed.description]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value ?? '—'}</dd></div>)}</dl></Card>
        <Card className="p-5"><h2 className="font-semibold">Current Resident</h2>{bed.allocation ? <dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs text-muted-foreground">Resident</dt><dd className="mt-1 font-medium">{bed.allocation.residentName}</dd></div><div><dt className="text-xs text-muted-foreground">Allocation date</dt><dd className="mt-1">{formatDate(bed.allocation.allocationDate)}</dd></div><div><dt className="text-xs text-muted-foreground">Expected vacating date</dt><dd className="mt-1">{bed.allocation.expectedVacatingDate ? formatDate(bed.allocation.expectedVacatingDate) : 'Not set'}</dd></div></dl> : <p className="mt-4 text-sm text-muted-foreground">No resident is currently assigned.</p>}</Card>
      </div>
      <Card className="p-5"><h2 className="font-semibold">Actions</h2><div className="mt-4 flex flex-wrap gap-2">{bed.status === 'Occupied' ? <Button onClick={() => act(releaseBed)} variant="secondary">Release Bed</Button> : bed.status === 'Available' ? <><Button onClick={() => setAssigning(true)}>Assign Demo Resident</Button><Button onClick={() => act(reserveBed)} variant="secondary">Reserve Bed</Button><Button onClick={() => act(markBedForMaintenance)} variant="secondary">Mark Maintenance</Button></> : <Button onClick={() => act((id) => updateBedStatus(id, 'Available'))} variant="secondary">Set Available</Button>}</div></Card>
      <Card className="p-5"><h2 className="font-semibold">Previous Allocation History</h2>{bed.history.length ? <ul className="mt-4 divide-y divide-border">{bed.history.map((item) => <li className="py-3 text-sm" key={item.id}><p className="font-medium">{item.residentName}</p><p className="text-xs text-muted-foreground">{formatDate(item.allocationDate)} → {item.releasedDate ? formatDate(item.releasedDate) : 'Open'} · {formatCurrency(item.monthlyRent)}</p></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">No previous allocations.</p>}</Card>
      <AllocateBedDialog bed={bed} onAssign={assignBed} onOpenChange={setAssigning} open={assigning} />
    </div>
  );
}
