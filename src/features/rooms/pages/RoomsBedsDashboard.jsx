import { AlertTriangle, Bed, BedDouble, BookmarkCheck, Building2, Layers3, UsersRound, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { StatCard } from '@/components/common/StatCard';
import { Card } from '@/components/ui/Card';
import { formatPercent } from '@/features/dashboard/utils/formatters';

import { OccupancyBar } from '../components/OccupancyBar';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { BedStatusLegend } from '../components/BedStatusLegend';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { groupFloors, scopedCollections, summarizeBeds } from '../utils/roomDashboard';

function Widget({ title, description, children }) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold">{title}</h2>
      {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </Card>
  );
}

export function RoomsBedsDashboard() {
  const domain = useRoomDomain();
  const [propertyId, setPropertyId] = useState('all');
  const [buildingId, setBuildingId] = useState('all');
  const scoped = useMemo(
    () => scopedCollections(domain, propertyId, buildingId),
    [domain, propertyId, buildingId],
  );
  const beds = scoped.beds;
  const bedSummary = summarizeBeds(beds);
  const propertyOptions = [{ label: 'All properties', value: 'all' }, ...domain.properties.map((property) => ({ label: property.name, value: property.id }))];
  const buildingOptions = [
    { label: 'All buildings', value: 'all' },
    ...domain.buildings.filter((building) => propertyId === 'all' || building.propertyId === propertyId)
      .map((building) => ({ label: building.name, value: building.id })),
  ];
  const floorSummary = groupFloors(scoped.floors, scoped.rooms);

  const stats = [
    ['Total Buildings', scoped.buildings.length, Building2],
    ['Total Floors', scoped.floors.length, Layers3],
    ['Total Rooms', scoped.rooms.length, BedDouble],
    ['Total Beds', beds.length, Bed],
    ['Occupied Beds', bedSummary.occupied, UsersRound],
    ['Available Beds', bedSummary.available, BedDouble],
    ['Reserved Beds', bedSummary.reserved, BookmarkCheck],
    ['Maintenance Beds', bedSummary.maintenance, Wrench],
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader description="Capacity, occupancy and allocation health across your portfolio." title="Rooms & Beds" />
      <div className="flex flex-col gap-3 sm:flex-row">
        <FilterDropdown label="Property" onChange={(event) => { setPropertyId(event.target.value); setBuildingId('all'); }} options={propertyOptions} value={propertyId} />
        <FilterDropdown label="Building" onChange={(event) => setBuildingId(event.target.value)} options={buildingOptions} value={buildingId} />
      </div>

      <section aria-label="Room and bed summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([title, value, Icon]) => <StatCard icon={Icon} key={title} title={title} value={value} />)}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Widget description="Occupied beds as a share of installed beds" title="Property-wise Occupancy">
          <ul className="space-y-4">
            {(propertyId === 'all' ? domain.properties : domain.properties.filter((property) => property.id === propertyId)).map((property) => {
              const summary = scopedCollections(domain, property.id);
              const occ = summary.beds.filter((bed) => bed.status === 'Occupied').length;
              return <li key={property.id}><p className="mb-2 text-sm font-medium">{property.name}</p><OccupancyBar occupied={occ} total={summary.beds.length} /></li>;
            })}
          </ul>
        </Widget>
        <Widget description="Room and bed totals per building" title="Building-wise Room Summary">
          <div className="divide-y divide-border">
            {scoped.buildings.map((building) => {
              const rooms = scoped.rooms.filter((room) => room.buildingId === building.id);
              const buildingBeds = rooms.flatMap((room) => room.beds);
              return <div className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={building.id}><div><p className="text-sm font-medium">{building.name}</p><p className="text-xs text-muted-foreground">{building.propertyName}</p></div><p className="text-sm"><span className="font-semibold">{rooms.length}</span> rooms · <span className="font-semibold">{buildingBeds.length}</span> beds</p></div>;
            })}
          </div>
        </Widget>
        <Widget description="Room and bed occupancy by level" title="Floor-wise Occupancy">
          <div className="divide-y divide-border">
            {floorSummary.slice(0, 8).map((floor) => (
              <div className="py-3 first:pt-0" key={floor.id}><p className="mb-2 text-sm font-medium">{floor.name} · {floor.buildingName}</p><OccupancyBar occupied={floor.occupied} total={floor.totalBeds} label={`${floor.totalRooms} rooms`} /></div>
            ))}
          </div>
        </Widget>
        <Widget description="Current bed distribution" title="Room Availability Overview">
          <BedStatusLegend />
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ['Available', bedSummary.available],
              ['Occupied', bedSummary.occupied],
              ['Reserved', bedSummary.reserved],
              ['Maintenance', bedSummary.maintenance],
            ].map(([label, count]) => <div className="rounded-xl bg-muted/50 p-4 text-center" key={label}><p className="text-2xl font-semibold">{count}</p><p className="text-xs text-muted-foreground">{label}</p></div>)}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Portfolio occupancy: <span className="font-semibold text-foreground">{formatPercent(beds.length ? bedSummary.occupied / beds.length * 100 : 0)}</span></p>
        </Widget>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Widget title="Recent Bed Allocations">
          <ul className="divide-y divide-border">
            {[...scoped.allocations].sort((a, b) => b.allocationDate.localeCompare(a.allocationDate)).slice(0, 6).map((allocation) => (
              <li className="py-3 first:pt-0" key={allocation.id}><p className="text-sm font-medium">{allocation.residentName}</p><p className="text-xs text-muted-foreground">Room {domain.roomMap[allocation.roomId]?.number} · {allocation.allocationDate} · {allocation.status}</p></li>
            ))}
          </ul>
        </Widget>
        <Widget title="Maintenance Alerts">
          {scoped.beds.filter((bed) => bed.status === 'Maintenance').length ? (
            <ul className="space-y-3">{scoped.beds.filter((bed) => bed.status === 'Maintenance').map((bed) => <li className="flex items-start gap-3 rounded-lg bg-red-50 p-3 dark:bg-red-950/25" key={bed.id}><AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" /><div><p className="text-sm font-medium">Bed {bed.number} · {bed.roomNumber}</p><p className="text-xs text-muted-foreground">{bed.buildingName} · maintenance required</p></div></li>)}</ul>
          ) : <p className="text-sm text-muted-foreground">No active maintenance alerts.</p>}
        </Widget>
      </div>
    </div>
  );
}
