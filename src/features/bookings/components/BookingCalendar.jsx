import { addDays, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, startOfMonth, startOfWeek, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const eventStyles = {
  checkin: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200',
  checkout: 'bg-violet-100 text-violet-800 dark:bg-violet-950/40 dark:text-violet-200',
  expiry: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  booking: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200',
};

export function BookingCalendar({ bookings, reservations, propertyId, buildingId, status, eventType }) {
  const [month, setMonth] = useState(new Date());
  const [view, setView] = useState('month');
  const events = useMemo(() => {
    const scoped = bookings.filter((booking) =>
      (propertyId === 'all' || booking.propertyId === propertyId) &&
      (buildingId === 'all' || booking.buildingId === buildingId) &&
      (status === 'all' || booking.status === status),
    );
    const rows = [];
    scoped.forEach((booking) => {
      rows.push({ id: `${booking.id}-booking`, bookingId: booking.id, type: 'booking', date: booking.bookingDate, label: `Booked · ${booking.residentName}` });
      if (booking.expectedCheckInDate) rows.push({ id: `${booking.id}-checkin`, bookingId: booking.id, type: 'checkin', date: booking.expectedCheckInDate, label: `Check-in · ${booking.residentName}` });
      if (booking.expectedCheckOutDate) rows.push({ id: `${booking.id}-checkout`, bookingId: booking.id, type: 'checkout', date: booking.expectedCheckOutDate, label: `Check-out · ${booking.residentName}` });
    });
    reservations.filter((reservation) => ['Active', 'Confirmed'].includes(reservation.status)).forEach((reservation) => rows.push({ id: `${reservation.id}-expiry`, bookingId: reservation.bookingId, type: 'expiry', date: reservation.expiresAt.slice(0, 10), label: `Expiry · ${reservation.residentName}` }));
    return rows.filter((event) => eventType === 'all' || event.type === eventType);
  }, [bookings, reservations, propertyId, buildingId, status, eventType]);
  const start = view === 'week' || view === 'day' ? startOfWeek(month, { weekStartsOn: 1 }) : startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const end = view === 'day' ? month : view === 'week' ? endOfWeek(month, { weekStartsOn: 1 }) : endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days = view === 'day' ? [month] : eachDayOfInterval({ start, end });
  const move = (direction) => setMonth((current) => view === 'week' ? addDays(current, direction * 7) : view === 'day' ? addDays(current, direction) : addMonths(current, direction));

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div className="flex items-center gap-2"><Button aria-label="Previous period" onClick={() => move(-1)} size="icon" variant="secondary"><ChevronLeft /></Button><Button onClick={() => setMonth(new Date())} size="sm" variant="secondary">Today</Button><Button aria-label="Next period" onClick={() => move(1)} size="icon" variant="secondary"><ChevronRight /></Button><h2 className="ml-2 font-semibold">{format(month, view === 'day' ? 'dd MMMM yyyy' : 'MMMM yyyy')}</h2></div>
        <div className="flex rounded-lg border border-border p-1">{['month', 'week', 'day', 'agenda'].map((mode) => <button className={cn('rounded-md px-3 py-1.5 text-xs font-medium', view === mode ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={mode} onClick={() => setView(mode)} type="button">{mode === 'agenda' ? 'Agenda' : mode[0].toUpperCase() + mode.slice(1)}</button>)}</div>
      </div>
      {view === 'agenda' ? (
        <ul className="divide-y divide-border px-5">{events.filter((event) => event.date.slice(0, 7) === format(month, 'yyyy-MM')).sort((a, b) => a.date.localeCompare(b.date)).map((event) => <li className="py-3" key={event.id}><Link className="text-sm font-medium hover:text-primary" to={`/bookings/${event.bookingId}`}>{event.label}</Link><p className="text-xs text-muted-foreground">{event.date}</p></li>)}</ul>
      ) : (
        <div className={cn('grid min-w-[700px]', view === 'day' ? 'grid-cols-1' : view === 'week' ? 'grid-cols-7' : 'grid-cols-7')}>
          {view !== 'day' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <div className="border-b border-r border-border bg-muted/40 p-2 text-center text-xs font-medium text-muted-foreground" key={day}>{day}</div>) : null}
          {days.map((day) => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const dayEvents = events.filter((event) => event.date === dayKey);
            return <div className={cn('min-h-32 border-b border-r border-border p-2', view === 'day' && 'min-h-80')} key={dayKey}><p className={cn('text-xs font-medium', isSameDay(day, new Date()) && 'text-primary')}>{format(day, 'd MMM')}</p><div className="mt-2 space-y-1">{dayEvents.slice(0, view === 'day' ? 30 : 4).map((event) => <Link className={cn('block truncate rounded px-1.5 py-1 text-[10px]', eventStyles[event.type])} key={event.id} to={`/bookings/${event.bookingId}`}>{event.label}</Link>)}</div></div>;
          })}
        </div>
      )}
    </Card>
  );
}
