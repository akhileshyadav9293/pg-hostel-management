import { Building2, Eye, Pencil } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';

import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { StatCard } from '@/components/common/StatCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

import { OccupancyBar } from '../components/OccupancyBar';
import { RecordActions } from '../components/RecordActions';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';
import { deriveBuilding } from '../utils/roomUtils';
import { nextCode } from '../utils/roomDashboard';

const tabs = ['Overview', 'Floors', 'Rooms', 'Beds', 'Activity History'];

export function BuildingDetailsPage() {
  const { buildingId } = useParams();
  const navigate = useNavigate();
  const domain = useRoomDomain();
  const raw = useRoomManagementStore((state) => state.buildings.find((building) => building.id === buildingId));
  const deleteBuilding = useRoomManagementStore((state) => state.deleteBuilding);
  const updateBuilding = useRoomManagementStore((state) => state.updateBuilding);
  const addBuilding = useRoomManagementStore((state) => state.addBuilding);
  const [tab, setTab] = useState('Overview');
  if (!raw) return <Navigate replace to="/404" />;
  const building = deriveBuilding(raw, domain.domain);
  const property = domain.propertyMap[building.propertyId];
  const beds = building.rooms.flatMap((room) => room.beds);
  const activities = domain.allocations.filter((item) => item.buildingId === building.id).slice(-8).reverse();
  const images = [building.coverImage, ...(building.galleryImages ?? [])].filter(Boolean);
  const duplicate = () => {
    const result = addBuilding({ ...raw, code: nextCode('BLD', domain.buildings), name: `${raw.name} Copy`, status: 'Inactive' });
    if (result.ok) navigate(`/rooms-beds/buildings/${result.data.id}/edit`);
  };
  const floorColumns = [
    { key: 'name', header: 'Floor', render: (value, floor) => `${value} · ${floor.number}` },
    { key: 'totalRooms', header: 'Rooms' },
    { key: 'totalBeds', header: 'Beds' },
    { key: 'occupiedBeds', header: 'Occupied' },
    { key: 'availableBeds', header: 'Available' },
    { key: 'occupancyRate', header: 'Occupancy', render: (_, floor) => <OccupancyBar occupied={floor.occupiedBeds} total={floor.totalBeds} /> },
  ];
  const roomColumns = [
    { key: 'number', header: 'Room', render: (value, room) => <Link className="font-medium hover:text-primary" to={`/rooms-beds/rooms/${room.id}`}>{value}</Link> },
    { key: 'type', header: 'Room Type' },
    { key: 'totalBeds', header: 'Capacity' },
    { key: 'occupiedBeds', header: 'Occupied' },
    { key: 'availableBeds', header: 'Available' },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
  ];
  const bedColumns = [
    { key: 'number', header: 'Bed' },
    { key: 'roomId', header: 'Room', render: (value) => domain.roomMap[value]?.number },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'allocation', header: 'Resident', render: (value) => value?.residentName ?? '—' },
    { key: 'actions', header: 'Action', render: (_, bed) => <Button asChild size="sm" variant="ghost"><Link to={`/rooms-beds/beds/${bed.id}`}><Eye /> Details</Link></Button> },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader description={`${property?.name ?? ''} · ${building.code}`} title={building.name} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><StatusBadge status={building.status} /><span className="text-sm text-muted-foreground">{building.type ?? 'PG Block'}</span></div>
        <div className="flex gap-2">
          <Button asChild variant="secondary"><Link to={`/rooms-beds/buildings/${building.id}/edit`}><Pencil /> Edit Building</Link></Button>
          <RecordActions editPath={`/rooms-beds/buildings/${building.id}/edit`} iconOnly={false} name={building.name} onDelete={() => { const result = deleteBuilding(building.id); if (result.ok) setTimeout(() => navigate('/rooms-beds/buildings'), 0); return result; }} onDuplicate={duplicate} onStatus={() => updateBuilding(building.id, { status: building.status === 'Active' ? 'Inactive' : 'Active' })} status={building.status} />
        </div>
      </div>
      {images.length ? <div className="grid gap-3 sm:grid-cols-3">{images.map((image, index) => <img alt={`${building.name} ${index + 1}`} className={cn('h-40 w-full rounded-xl object-cover', index === 0 && 'sm:col-span-2 sm:row-span-2 sm:h-full')} key={`${image}-${index}`} src={image} />)}</div> : null}

      <div role="tablist" aria-label="Building details" className="flex overflow-x-auto rounded-xl border border-border bg-card p-1">
        {tabs.map((item) => <button aria-selected={tab === item} className={cn('shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium', tab === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={item} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}
      </div>
      <section role="tabpanel">
        {tab === 'Overview' ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
              {[['Total Floors', building.floors.length], ['Total Rooms', building.totalRooms], ['Total Beds', building.totalBeds], ['Occupied Beds', building.occupiedBeds], ['Available Beds', building.availableBeds], ['Occupancy', `${building.occupancyRate.toFixed(1)}%`]].map(([label, value]) => <StatCard key={label} title={label} value={value} />)}
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><Building2 className="size-4 text-primary" />Building Information</h2><dl className="mt-4 grid grid-cols-2 gap-4 text-sm">{[['Property', property?.name], ['Type', building.type ?? 'PG Block'], ['Address', building.address ?? property?.addressLine1], ['Manager', building.managerName ?? property?.manager], ['Contact', building.contactNumber ?? property?.primaryContact], ['Code', building.code]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value || '—'}</dd></div>)}</dl></Card>
              <Card className="p-5"><h2 className="font-semibold">Property Information</h2><p className="mt-4 text-sm font-medium">{property?.name}</p><p className="mt-1 text-sm text-muted-foreground">{[property?.addressLine1, property?.city, property?.state].filter(Boolean).join(', ')}</p><p className="mt-4 text-xs text-muted-foreground">{building.description || 'No building description provided.'}</p></Card>
            </div>
          </div>
        ) : null}
        {tab === 'Floors' ? <DataTable caption="Building floors" columns={floorColumns} data={building.floors} emptyState={{ title: 'No floors' }} getRowId={(row) => row.id} /> : null}
        {tab === 'Rooms' ? <DataTable caption="Building rooms" columns={roomColumns} data={building.rooms} emptyState={{ title: 'No rooms' }} getRowId={(row) => row.id} /> : null}
        {tab === 'Beds' ? <DataTable caption="Building beds" columns={bedColumns} data={beds} emptyState={{ title: 'No beds' }} getRowId={(row) => row.id} /> : null}
        {tab === 'Activity History' ? <Card className="p-5">{activities.length ? <ul className="divide-y divide-border">{activities.map((item) => <li className="py-3 text-sm" key={item.id}><p className="font-medium">{item.residentName} allocated</p><p className="text-xs text-muted-foreground">Bed allocation · {item.allocationDate} · {item.status}</p></li>)}</ul> : <EmptyState description="No allocations have been recorded for this building." title="No activity" />}</Card> : null}
      </section>
    </div>
  );
}
