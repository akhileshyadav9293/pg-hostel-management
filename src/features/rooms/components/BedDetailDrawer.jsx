import { CalendarDays, IndianRupee, MapPin, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';

import { CommonDrawer } from '@/components/common/CommonDrawer';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';

import { EntityStatusBadge } from './EntityStatusBadge';

export function BedDetailDrawer({ bed, open, onClose, room, floor, building, property, onAssign, onRelease, onReserve, onMaintenance }) {
  return (
    <CommonDrawer
      description={bed ? `${bed.code} · ${room?.roomNumber ?? ''}` : ''}
      footer={
        bed ? (
          <div className="grid grid-cols-2 gap-2">
            {bed.status === 'Occupied' ? (
              <Button className="col-span-2" onClick={() => onRelease?.(bed)} variant="secondary">Release bed</Button>
            ) : bed.status === 'Available' ? (
              <>
                <Button onClick={() => onAssign?.(bed)}>Assign resident</Button>
                <Button onClick={() => onReserve?.(bed)} variant="secondary">Reserve</Button>
                <Button className="col-span-2" onClick={() => onMaintenance?.(bed)} variant="secondary">Mark maintenance</Button>
              </>
            ) : (
              <Button className="col-span-2" onClick={() => onReserve?.(bed)} variant="secondary">Set available</Button>
            )}
            <Button asChild className="col-span-2" variant="ghost">
              <Link to={`/rooms-beds/beds/${bed.id}`}>Open full details</Link>
            </Button>
          </div>
        ) : null
      }
      onOpenChange={(value) => !value && onClose()}
      open={open}
      title={bed ? `Bed ${bed.bedNumber ?? bed.number}` : 'Bed details'}
    >
      {bed ? (
        <div className="space-y-5">
          <EntityStatusBadge status={bed.status} />
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Bed code</dt>
              <dd className="mt-1 font-medium">{bed.code}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Bed type</dt>
              <dd className="mt-1 font-medium">{bed.type}</dd>
            </div>
            <div className="col-span-2 flex gap-2">
              <MapPin className="mt-0.5 size-4 text-primary" />
              <dd>{property?.name} · {building?.name} · {floor?.name} · Room {room?.roomNumber}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Monthly rent</dt>
              <dd className="mt-1 flex items-center gap-1 font-medium"><IndianRupee className="size-3.5" />{bed.monthlyRent}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Security deposit</dt>
              <dd className="mt-1 font-medium">₹{bed.securityDeposit}</dd>
            </div>
          </dl>

          <section className="rounded-lg border border-border p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><UserRound className="size-4 text-primary" /> Current resident</h3>
            {bed.allocation ? (
              <div className="mt-3 space-y-2 text-sm">
                <p className="font-medium">{bed.allocation.residentName}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5" />
                  Since {formatDate(bed.allocation.allocationDate)}
                </p>
                {bed.allocation.expectedVacatingDate ? <p className="text-xs text-muted-foreground">Expected vacating: {formatDate(bed.allocation.expectedVacatingDate)}</p> : null}
              </div>
            ) : <p className="mt-3 text-sm text-muted-foreground">No active resident allocation.</p>}
          </section>

          <section>
            <h3 className="text-sm font-semibold">Allocation history</h3>
            {bed.history?.length ? (
              <ul className="mt-3 divide-y divide-border">
                {bed.history.map((item) => (
                  <li className="py-3 text-xs" key={item.id}>
                    <p className="font-medium">{item.residentName} · {item.action}</p>
                    <p className="mt-1 text-muted-foreground">{formatDate(item.allocationDate)}{item.releasedDate ? ` → ${formatDate(item.releasedDate)}` : ''}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted-foreground">No previous allocations.</p>}
          </section>
        </div>
      ) : null}
    </CommonDrawer>
  );
}
