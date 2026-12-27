import { Clock3 } from 'lucide-react';

import { Card } from '@/components/ui/Card';

import { isExpiryUrgent, reservationRemaining } from '../utils/bookingHelpers';

export function ReservationExpiry({ reservation }) {
  if (!reservation) return <p className="text-sm text-muted-foreground">No active reservation.</p>;
  return <Card className="p-4"><div className="flex items-center gap-3"><Clock3 className={isExpiryUrgent(reservation.expiresAt) ? 'size-5 text-destructive' : 'size-5 text-primary'} /><div><p className="text-sm font-medium">{reservation.id}</p><p className="text-xs text-muted-foreground">Expires {reservationRemaining(reservation.expiresAt)}</p></div><span className="ml-auto text-xs font-medium">{reservation.status}</span></div></Card>;
}
