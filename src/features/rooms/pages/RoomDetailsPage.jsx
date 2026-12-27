import { useState } from 'react';
import { BedDouble, Pencil, Plus } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/cn';

import { AllocateBedDialog } from '../components/AllocateBedDialog';
import { BedDetailDrawer } from '../components/BedDetailDrawer';
import { BedLayout } from '../components/BedLayout';
import { BedStatusLegend } from '../components/BedStatusLegend';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function RoomDetailsPage() {
  const { roomId } = useParams();
  const domain = useRoomDomain();
  const getRoomById = useRoomManagementStore((state) => state.getRoomById);
  const assignBed = useRoomManagementStore((state) => state.assignBed);
  const releaseBed = useRoomManagementStore((state) => state.releaseBed);
  const reserveBed = useRoomManagementStore((state) => state.reserveBed);
  const markBedForMaintenance = useRoomManagementStore((state) => state.markBedForMaintenance);
  const updateBedStatus = useRoomManagementStore((state) => state.updateBedStatus);
  const room = getRoomById(roomId);
  const [tab, setTab] = useState('Overview');
  const [selectedBed, setSelectedBed] = useState(null);
  const [assigning, setAssigning] = useState(null);
  if (!room) return <Navigate replace to="/404" />;
  const property = domain.propertyMap[room.propertyId];
  const building = domain.buildingMap[room.buildingId];
  const floor = domain.floorMap[room.floorId];
  const activeAllocations = domain.allocations.filter((item) => item.roomId === room.id && item.status === 'Active');
  const history = domain.allocations.filter((item) => item.roomId === room.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const act = (action, bed) => {
    const result = action(bed.id);
    toast[result.ok ? 'success' : 'error'](result.ok ? 'Bed updated' : result.error);
    setSelectedBed(null);
  };
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader description={`${property?.name} · ${building?.name} · ${floor?.name}`} title={`Room ${room.number}`} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><StatusBadge status={room.status} /><span className="text-sm text-muted-foreground">{room.category ?? room.type}</span></div>
        <div className="flex gap-2"><Button asChild variant="secondary"><Link to={`/rooms-beds/rooms/${room.id}/edit`}><Pencil /> Edit Room</Link></Button><Button asChild><Link to={`/rooms-beds/beds/add?roomId=${room.id}`}><Plus /> Add Bed</Link></Button></div>
      </div>
      {room.coverImage ? <img alt={`Room ${room.number}`} className="h-64 w-full rounded-xl object-cover" src={room.coverImage} /> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={BedDouble} title="Bed Capacity" value={`${room.totalBeds}/${room.bedCapacity}`} /><StatCard title="Occupied Beds" value={room.occupiedBeds} /><StatCard title="Available Beds" value={room.availableBeds} /><StatCard title="Monthly Rent" value={formatCurrency(room.monthlyRent)} /></div>
      <div aria-label="Room details" className="flex overflow-x-auto rounded-xl border border-border bg-card p-1" role="tablist">
        {['Overview', 'Bed Layout', 'Current Allocations', 'Room History'].map((item) => <button aria-selected={tab === item} className={cn('shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium', tab === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={item} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}
      </div>
      <section role="tabpanel">
        {tab === 'Overview' ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5"><h2 className="font-semibold">Room Information</h2><dl className="mt-4 grid grid-cols-2 gap-4 text-sm">{[['Room number', room.number], ['Room name', room.name], ['Code', room.code], ['Type', room.type], ['Category', room.category], ['Room size', room.roomSize], ['Configuration', room.bedConfiguration], ['Status', room.status]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value || '—'}</dd></div>)}</dl></Card>
            <Card className="p-5"><h2 className="font-semibold">Facilities & Pricing</h2><div className="mt-4 flex flex-wrap gap-2">{(room.amenities ?? []).map((item) => <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary" key={item}>{item}</span>)}</div><dl className="mt-5 grid grid-cols-2 gap-4 text-sm">{[['Rent', formatCurrency(room.monthlyRent)], ['Deposit', formatCurrency(room.securityDeposit ?? 0)], ['Booking', formatCurrency(room.bookingAmount ?? 0)], ['Maintenance', formatCurrency(room.maintenanceCharges ?? 0)]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl></Card>
          </div>
        ) : null}
        {tab === 'Bed Layout' ? <div className="space-y-5"><BedStatusLegend /><BedLayout beds={room.beds} onSelect={setSelectedBed} /></div> : null}
        {tab === 'Current Allocations' ? <Card className="overflow-hidden"><ul className="divide-y divide-border px-5">{activeAllocations.map((item) => <li className="flex items-center justify-between gap-3 py-4" key={item.id}><div><p className="font-medium">{item.residentName}</p><p className="text-xs text-muted-foreground">Bed {domain.beds.find((bed) => bed.id === item.bedId)?.number} · Since {formatDate(item.allocationDate)} · {formatCurrency(item.monthlyRent)}/month</p></div><Button asChild size="sm" variant="ghost"><Link to={`/rooms-beds/beds/${item.bedId}`}>Manage</Link></Button></li>)}</ul>{!activeAllocations.length ? <p className="p-5 text-sm text-muted-foreground">No current allocations.</p> : null}</Card> : null}
        {tab === 'Room History' ? <Card className="p-5">{history.map((item) => <div className="border-b border-border py-3 last:border-0" key={item.id}><p className="text-sm font-medium">{item.residentName} · {item.status}</p><p className="text-xs text-muted-foreground">{formatDate(item.allocationDate)}{item.releasedDate ? ` to ${formatDate(item.releasedDate)}` : ''} · {item.notes}</p></div>)}{!history.length ? <p className="text-sm text-muted-foreground">No room history.</p> : null}</Card> : null}
      </section>
      <BedDetailDrawer
        bed={selectedBed}
        building={building}
        floor={floor}
        onAssign={(bed) => { setAssigning(bed); setSelectedBed(null); }}
        onClose={() => setSelectedBed(null)}
        onMaintenance={(bed) => act(markBedForMaintenance, bed)}
        onRelease={(bed) => act(releaseBed, bed)}
        onReserve={(bed) => act(bed.status === 'Reserved' ? reserveBed : (id) => updateBedStatus(id, 'Available'), bed)}
        open={Boolean(selectedBed)}
        property={property}
        room={room}
      />
      <AllocateBedDialog bed={assigning} onAssign={assignBed} onOpenChange={(open) => !open && setAssigning(null)} open={Boolean(assigning)} />
    </div>
  );
}
