import { BedDouble, Eye, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BookingStatusBadge } from './BookingStatusBadge';

export function BookingCards({ bookings, roomDomain }) {
  return (
    <div className="ui-stagger grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {bookings.map((booking) => {
        const property = roomDomain.properties.find((item) => item.id === booking.propertyId);
        const room = roomDomain.rooms.find((item) => item.id === booking.roomId);
        const bed = roomDomain.beds.find((item) => item.id === booking.bedId);
        return (
          <Card className="p-5" key={booking.id}>
            <div className="flex items-start justify-between gap-3"><div><p className="font-mono text-[10px] text-muted-foreground">{booking.id}</p><h2 className="mt-1 font-semibold">{booking.residentName}</h2></div><BookingStatusBadge status={booking.status} /></div>
            <p className="mt-3 text-sm text-muted-foreground">{property?.name ?? 'Property not selected'}</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground"><BedDouble className="size-3.5" />Room {room?.number ?? '—'} / Bed {bed?.number ?? '—'}</p>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-border py-4 text-sm"><div><dt className="text-xs text-muted-foreground">Expected check-in</dt><dd className="mt-1 font-medium">{formatDate(booking.expectedCheckInDate)}</dd></div><div><dt className="text-xs text-muted-foreground">Booking amount</dt><dd className="mt-1 font-medium">{formatCurrency(booking.finalAmount ?? booking.bookingAmount)}</dd></div></dl>
            <div className="mt-4 flex items-center justify-between"><StatusBadge status={booking.paymentStatus} /><div className="flex gap-1"><Button aria-label={`View ${booking.id}`} asChild size="icon" variant="ghost"><Link to={`/bookings/${booking.id}`}><Eye /></Link></Button><Button aria-label={`Edit ${booking.id}`} asChild size="icon" variant="ghost"><Link to={`/bookings/${booking.id}/edit`}><Pencil /></Link></Button></div></div>
          </Card>
        );
      })}
    </div>
  );
}
