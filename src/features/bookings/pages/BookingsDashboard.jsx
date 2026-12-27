import { BedDouble, CalendarDays, Plus, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BookingDistribution, BookingTrends } from '../components/BookingCharts';
import { BookingStats } from '../components/BookingStats';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { BookingsNav } from '../components/BookingsNav';
import { useBookings } from '../hooks/useBookings';
import { isExpiryUrgent, reservationRemaining } from '../utils/bookingHelpers';
import { useBookingStore } from '../store/bookingStore';

function Widget({ title, children, action }) {
  return <Card className="overflow-hidden"><div className="flex items-center justify-between gap-3 p-5"><h2 className="font-semibold">{title}</h2>{action}</div><div className="px-5 pb-5">{children}</div></Card>;
}

export function BookingsDashboard() {
  const domain = useBookings();
  const refresh = useBookingStore((state) => state.refresh);
  const [propertyId, setPropertyId] = useState('all');
  const [dateRange, setDateRange] = useState('365');
  useEffect(() => { refresh(); }, [refresh]);
  const cutoff = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() - Number(dateRange));
    return date.toISOString().slice(0, 10);
  }, [dateRange]);
  const bookings = domain.bookings.filter((booking) =>
    (propertyId === 'all' || booking.propertyId === propertyId) &&
    booking.bookingDate >= cutoff,
  );
  const today = new Date().toISOString().slice(0, 10);
  const todayCheckIns = bookings.filter((booking) => booking.expectedCheckInDate === today);
  const upcoming = bookings.filter((booking) => booking.expectedCheckInDate > today && ['Pending', 'Reserved', 'Confirmed'].includes(booking.status)).sort((a, b) => a.expectedCheckInDate.localeCompare(b.expectedCheckInDate));
  const activeReservations = domain.reservations.filter((reservation) => ['Active', 'Confirmed'].includes(reservation.status) && (propertyId === 'all' || reservation.propertyId === propertyId));
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <BookingsNav />
      <PageHeader actions={<Button asChild><Link to="/bookings/add"><Plus />New Booking</Link></Button>} description="Reservations, advances, check-ins and waitlist activity." title="Booking Dashboard" />
      <div className="flex flex-col gap-3 sm:flex-row">
        <FilterDropdown label="Property" onChange={(event) => setPropertyId(event.target.value)} options={[{ label: 'All properties', value: 'all' }, ...domain.roomDomain.properties.map((item) => ({ label: item.name, value: item.id }))]} value={propertyId} />
        <FilterDropdown label="Booking date range" onChange={(event) => setDateRange(event.target.value)} options={[{ label: 'Last 7 days', value: '7' }, { label: 'Last 30 days', value: '30' }, { label: 'Last 90 days', value: '90' }, { label: 'Last 12 months', value: '365' }, { label: 'All records', value: '3650' }]} value={dateRange} />
      </div>
      <BookingStats bookings={bookings} reservations={domain.reservations} waitlist={domain.waitlist} />
      <div className="grid gap-6 xl:grid-cols-3">
        <BookingTrends bookings={bookings} />
        <BookingDistribution bookings={bookings} />
        <Card className="p-5"><h2 className="font-semibold">Quick Actions</h2><div className="mt-5 grid gap-3">{[[Plus, 'Create New Booking', '/bookings/add'], [BedDouble, 'Check Bed Availability', '/rooms-beds/beds'], [CalendarDays, 'View Booking Calendar', '/bookings/calendar'], [UserPlus, 'Add to Waitlist', '/bookings/waitlist']].map(([Icon, label, to]) => <Button asChild key={label} variant="secondary"><Link to={to}><Icon />{label}</Link></Button>)}</div></Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Widget action={<Button asChild size="sm" variant="ghost"><Link to="/bookings/list">View all</Link></Button>} title="Recent Bookings">
          <ul className="divide-y divide-border">{[...bookings].sort((a, b) => b.bookingDate.localeCompare(a.bookingDate)).slice(0, 6).map((booking) => <li className="flex items-center justify-between gap-3 py-3 first:pt-0" key={booking.id}><div><Link className="text-sm font-medium hover:text-primary" to={`/bookings/${booking.id}`}>{booking.residentName}</Link><p className="font-mono text-[10px] text-muted-foreground">{booking.id} · {formatDate(booking.bookingDate)}</p></div><BookingStatusBadge status={booking.status} /></li>)}</ul>
        </Widget>
        <Widget title="Today's Check-ins">
          {todayCheckIns.length ? <ul className="divide-y divide-border">{todayCheckIns.map((booking) => <li className="flex justify-between gap-3 py-3" key={booking.id}><div><Link className="text-sm font-medium hover:text-primary" to={`/bookings/${booking.id}`}>{booking.residentName}</Link><p className="text-xs text-muted-foreground">{domain.roomDomain.properties.find((item) => item.id === booking.propertyId)?.name}</p></div><BookingStatusBadge status={booking.status} /></li>)}</ul> : <p className="text-sm text-muted-foreground">No check-ins scheduled today.</p>}
        </Widget>
        <Widget title="Upcoming Check-ins">
          <ul className="divide-y divide-border">{upcoming.slice(0, 6).map((booking) => <li className="flex justify-between gap-3 py-3 first:pt-0" key={booking.id}><div><Link className="text-sm font-medium hover:text-primary" to={`/bookings/${booking.id}`}>{booking.residentName}</Link><p className="text-xs text-muted-foreground">{formatDate(booking.expectedCheckInDate)}</p></div><StatusBadge status={booking.status} /></li>)}{!upcoming.length ? <li className="py-3 text-sm text-muted-foreground">No upcoming check-ins.</li> : null}</ul>
        </Widget>
        <Widget title="Upcoming Reservation Expiry">
          <ul className="divide-y divide-border">{activeReservations.sort((a, b) => a.expiresAt.localeCompare(b.expiresAt)).slice(0, 6).map((reservation) => <li className="flex items-center justify-between gap-3 py-3 first:pt-0" key={reservation.id}><div><p className="text-sm font-medium">{reservation.residentName}</p><p className="text-xs text-muted-foreground">{reservation.id} · {reservationRemaining(reservation.expiresAt)}</p></div><span className={isExpiryUrgent(reservation.expiresAt) ? 'text-xs font-medium text-destructive' : 'text-xs text-muted-foreground'}>{reservation.status}</span></li>)}</ul>
        </Widget>
      </div>
      <Widget title="Property-wise Booking Statistics">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{domain.roomDomain.properties.filter((property) => propertyId === 'all' || property.id === propertyId).map((property) => { const rows = bookings.filter((booking) => booking.propertyId === property.id); return <div className="rounded-xl bg-muted/40 p-4" key={property.id}><p className="font-medium">{property.name}</p><p className="mt-2 text-2xl font-semibold">{rows.length}</p><p className="text-xs text-muted-foreground">{formatCurrency(rows.reduce((sum, booking) => sum + booking.bookingAmount, 0))} booking amount</p></div>; })}</div>
      </Widget>
      <Widget title="Recent Booking Activities">
        <ul className="divide-y divide-border">{domain.activities.slice(0, 8).map((activity) => <li className="py-3 first:pt-0" key={activity.id}><p className="text-sm font-medium">{activity.title}</p><p className="text-xs text-muted-foreground">{activity.description}</p></li>)}</ul>
      </Widget>
    </div>
  );
}
