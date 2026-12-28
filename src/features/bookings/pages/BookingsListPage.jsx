import { Download, LayoutGrid, Plus, RefreshCw, Rows3 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Button } from '@/components/ui/Button';

import { BookingCards } from '../components/BookingCard';
import { BookingFilters } from '../components/BookingFilters';
import { BookingTable } from '../components/BookingTable';
import { BookingsNav } from '../components/BookingsNav';
import { useBookingFilters } from '../hooks/useBookingFilters';
import { useBookings } from '../hooks/useBookings';
import { bookingCsv } from '../services/bookingService';
import { useBookingStore } from '../store/bookingStore';

export function BookingsListPage() {
  const domain = useBookings();
  const controls = useBookingFilters(domain.bookings, domain.roomDomain);
  const refresh = useBookingStore((state) => state.refresh);
  const [view, setView] = useState('table');
  const buildings = domain.roomDomain.buildings.filter((item) => !controls.filters.propertyId || controls.filters.propertyId === 'all' || item.propertyId === controls.filters.propertyId);
  const floors = domain.roomDomain.floors.filter((item) => !controls.filters.buildingId || controls.filters.buildingId === 'all' || item.buildingId === controls.filters.buildingId);
  const rooms = domain.roomDomain.rooms.filter((item) => !controls.filters.floorId || controls.filters.floorId === 'all' || item.floorId === controls.filters.floorId);
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <BookingsNav />
      <PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => { refresh(); toast.success('Booking data refreshed'); }} size="sm" variant="secondary"><RefreshCw />Refresh</Button><Button onClick={() => { bookingCsv(controls.filtered, domain.roomDomain); toast.success('Bookings exported'); }} size="sm" variant="secondary"><Download />Export CSV</Button><Button asChild><Link to="/bookings/add"><Plus />New Booking</Link></Button></div>} description="Search, filter, reserve and manage prospective resident bookings." title="Bookings" />
      <BookingFilters buildings={buildings} controls={controls} floors={floors} properties={domain.roomDomain.properties} rooms={rooms} />
      <div className="flex justify-end gap-1 rounded-lg border border-border p-1 sm:ml-auto sm:w-fit"><Button aria-label="Table view" onClick={() => setView('table')} size="icon" variant={view === 'table' ? 'secondary' : 'ghost'}><Rows3 /></Button><Button aria-label="Grid view" onClick={() => setView('grid')} size="icon" variant={view === 'grid' ? 'secondary' : 'ghost'}><LayoutGrid /></Button></div>
      <div
        aria-live="polite"
        className="ui-view-enter space-y-5"
        key={`${view}-${controls.pagination.page}`}
      >
        {view === 'table' ? <BookingTable bookings={controls.rows} pagination={controls.pagination} roomDomain={domain.roomDomain} /> : <><BookingCards bookings={controls.rows} roomDomain={domain.roomDomain} /><div className="overflow-hidden rounded-xl border border-border bg-card"><Pagination {...controls.pagination} /></div></>}
      </div>
    </div>
  );
}
