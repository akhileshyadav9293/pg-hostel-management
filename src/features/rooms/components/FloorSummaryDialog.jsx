import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/common/EmptyState';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { OccupancyBar } from './OccupancyBar';

export function FloorSummaryDialog({ floor, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle className="text-lg font-semibold">{floor?.name ?? 'Floor'}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">{floor?.buildingName} · Floor number {floor?.number}</DialogDescription>
        {floor ? (
          <div className="mt-5 space-y-4">
            <OccupancyBar occupied={floor.occupiedBeds} total={floor.totalBeds} />
            {floor.rooms?.length ? <ul className="divide-y divide-border">{floor.rooms.map((room) => <li className="flex items-center justify-between gap-3 py-3" key={room.id}><div><Link className="text-sm font-medium hover:text-primary" to={`/rooms-beds/rooms/${room.id}`}>Room {room.number}</Link><p className="text-xs text-muted-foreground">{room.type} · {room.occupiedBeds}/{room.totalBeds} occupied</p></div><span className="text-xs text-muted-foreground">{room.occupancyStatus}</span></li>)}</ul> : <EmptyState description="This floor has no rooms." title="No room inventory" />}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
