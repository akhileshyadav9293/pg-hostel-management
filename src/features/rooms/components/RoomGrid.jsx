import { BedDouble, Eye, MapPin, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { OccupancyBar } from './OccupancyBar';

export function RoomGrid({ rooms }) {
  if (!rooms.length) return <Card><EmptyState description="Try changing the room filters." title="No rooms found" /></Card>;
  return (
    <div className="ui-stagger grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
      {rooms.map((room) => (
        <Card className="overflow-hidden" key={room.id}>
          <div className="relative h-36 bg-gradient-to-br from-primary/15 to-muted">
            {room.coverImage ? <img alt={`Room ${room.number}`} className="size-full object-cover" src={room.coverImage} /> : <BedDouble className="absolute inset-0 m-auto size-12 text-primary/50" />}
            <div className="absolute left-3 top-3"><StatusBadge status={room.status} /></div>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Room {room.number}</h2><p className="text-xs text-muted-foreground">{room.category} · {room.type}</p></div><p className="font-mono text-[10px] text-muted-foreground">{room.code}</p></div>
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground"><MapPin className="mt-0.5 size-3.5 shrink-0" />{room.propertyName} · {room.buildingName} · {room.floorName}</p>
            <div className="grid grid-cols-3 divide-x divide-border rounded-lg bg-muted/40 py-3 text-center text-sm"><div><p className="font-semibold">{room.totalBeds}</p><p className="text-[10px] text-muted-foreground">Beds</p></div><div><p className="font-semibold">{room.occupiedBeds}</p><p className="text-[10px] text-muted-foreground">Occupied</p></div><div><p className="font-semibold">{room.availableBeds}</p><p className="text-[10px] text-muted-foreground">Available</p></div></div>
            <OccupancyBar occupied={room.occupiedBeds} total={room.totalBeds} />
            <div className="flex items-center justify-between border-t border-border pt-4"><div><p className="text-[10px] text-muted-foreground">Monthly rent</p><p className="font-semibold">{formatCurrency(room.monthlyRent)}</p></div><div className="flex gap-1"><Button asChild size="sm"><Link to={`/rooms-beds/rooms/${room.id}`}><Eye /> Details</Link></Button><Button aria-label={`Edit room ${room.number}`} asChild size="icon" variant="secondary"><Link to={`/rooms-beds/rooms/${room.id}/edit`}><Pencil /></Link></Button></div></div>
          </div>
        </Card>
      ))}
    </div>
  );
}
