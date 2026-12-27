import { useState } from 'react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';

import { BookingCalendar } from '../components/BookingCalendar';
import { BookingsNav } from '../components/BookingsNav';
import { useBookings } from '../hooks/useBookings';

export function BookingCalendarPage() {
  const domain = useBookings();
  const [propertyId, setPropertyId] = useState('all');
  const [buildingId, setBuildingId] = useState('all');
  const [status, setStatus] = useState('all');
  const [eventType, setEventType] = useState('all');
  return <div className="mx-auto max-w-[1600px] space-y-6"><BookingsNav /><PageHeader description="Booking, check-in, check-out and reservation-expiry events." title="Booking Calendar" /><Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"><FilterDropdown label="Property" onChange={(event) => { setPropertyId(event.target.value); setBuildingId('all'); }} options={[{ label: 'All properties', value: 'all' }, ...domain.roomDomain.properties.map((item) => ({ label: item.name, value: item.id }))]} value={propertyId} /><FilterDropdown label="Building" onChange={(event) => setBuildingId(event.target.value)} options={[{ label: 'All buildings', value: 'all' }, ...domain.roomDomain.buildings.filter((item) => propertyId === 'all' || item.propertyId === propertyId).map((item) => ({ label: item.name, value: item.id }))]} value={buildingId} /><FilterDropdown label="Booking status" onChange={(event) => setStatus(event.target.value)} options={[{ label: 'All statuses', value: 'all' }, 'Pending', 'Confirmed', 'Checked In', 'Cancelled', 'Expired']} value={status} /><FilterDropdown label="Event type" onChange={(event) => setEventType(event.target.value)} options={[{ label: 'All events', value: 'all' }, { label: 'Bookings', value: 'booking' }, { label: 'Check-ins', value: 'checkin' }, { label: 'Check-outs', value: 'checkout' }, { label: 'Reservation expiry', value: 'expiry' }]} value={eventType} /></Card><div className="overflow-x-auto"><BookingCalendar bookings={domain.bookings} buildingId={buildingId} eventType={eventType} propertyId={propertyId} reservations={domain.reservations} status={status} /></div></div>;
}
