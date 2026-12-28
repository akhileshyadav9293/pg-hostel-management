import { useState } from 'react';
import { Eye, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination } from '@/components/common/Pagination';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { toast } from 'sonner';

import { DirectoryFilterBar } from '../components/DirectoryFilterBar';
import { OccupancyBar } from '../components/OccupancyBar';
import { RoomGrid } from '../components/RoomGrid';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useDirectory } from '../hooks/useDirectory';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';

const categories = ['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing', 'Five Sharing', 'Dormitory', 'Custom Capacity'];

export function RoomsPage() {
  const domain = useRoomDomain();
  const deleteRoom = useRoomManagementStore((state) => state.deleteRoom);
  const [view, setView] = useState('grid');
  const [deleting, setDeleting] = useState(null);
  const directory = useDirectory(domain.rooms, view === 'grid' ? 6 : 8);
  const filters = [
    { key: 'propertyId', label: 'Property', value: directory.filters.propertyId ?? 'all', options: [{ label: 'All properties', value: 'all' }, ...domain.properties.map((item) => ({ label: item.name, value: item.id }))] },
    { key: 'buildingId', label: 'Building', value: directory.filters.buildingId ?? 'all', options: [{ label: 'All buildings', value: 'all' }, ...domain.buildings.filter((item) => directory.filters.propertyId === undefined || directory.filters.propertyId === 'all' || item.propertyId === directory.filters.propertyId).map((item) => ({ label: item.name, value: item.id }))] },
    { key: 'floorId', label: 'Floor', value: directory.filters.floorId ?? 'all', options: [{ label: 'All floors', value: 'all' }, ...domain.floors.filter((item) => !directory.filters.buildingId || directory.filters.buildingId === 'all' || item.buildingId === directory.filters.buildingId).map((item) => ({ label: `${item.buildingName} · ${item.name}`, value: item.id }))] },
    { key: 'category', label: 'Room category', value: directory.filters.category ?? 'all', options: [{ label: 'All categories', value: 'all' }, ...categories] },
    { key: 'status', label: 'Status', value: directory.filters.status ?? 'all', options: [{ label: 'All statuses', value: 'all' }, 'Active', 'Inactive', 'Maintenance'] },
    { key: 'sort', label: 'Sort rooms', value: directory.sort, options: [{ label: 'Room number', value: 'name' }, { label: 'Occupancy', value: 'occupancy' }, { label: 'Newest', value: 'newest' }] },
  ];
  const columns = [
    { key: 'number', header: 'Room Number', render: (value, room) => <Link className="font-medium hover:text-primary" to={`/rooms-beds/rooms/${room.id}`}>{value}</Link> },
    { key: 'propertyName', header: 'Property' }, { key: 'buildingName', header: 'Building' }, { key: 'floorName', header: 'Floor' },
    { key: 'type', header: 'Room Type' }, { key: 'totalBeds', header: 'Capacity' }, { key: 'occupiedBeds', header: 'Occupied' }, { key: 'availableBeds', header: 'Available' },
    { key: 'monthlyRent', header: 'Monthly Rent', render: formatCurrency }, { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, room) => <div className="flex"><Button aria-label={`View room ${room.number}`} asChild size="icon" variant="ghost"><Link to={`/rooms-beds/rooms/${room.id}`}><Eye /></Link></Button><Button aria-label={`Edit room ${room.number}`} asChild size="icon" variant="ghost"><Link to={`/rooms-beds/rooms/${room.id}/edit`}><Pencil /></Link></Button><Button onClick={() => setDeleting(room)} size="sm" variant="ghost">Delete</Button></div> },
  ];
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader addLabel="Add Room" addTo="/rooms-beds/rooms/add" description="Room inventory, capacity and bed availability." title="Rooms" />
      <DirectoryFilterBar clear={directory.clear} filters={filters} onFilter={(key, value) => key === 'sort' ? directory.setSort(value) : directory.setFilter(key, value)} onSearch={directory.setSearch} onView={setView} placeholder="Search room number" search={directory.search} view={view} />
      <div
        aria-live="polite"
        className="ui-view-enter space-y-5"
        key={`${view}-${directory.pagination.page}`}
      >
        {view === 'grid' ? <><RoomGrid rooms={directory.rows} /><div className="overflow-hidden rounded-xl border border-border bg-card"><Pagination {...directory.pagination} /></div></> : <DataTable caption="Rooms" columns={columns} data={directory.rows} emptyState={{ title: 'No rooms found' }} getRowId={(row) => row.id} pagination={directory.pagination} />}
      </div>
      <ConfirmDialog
        confirmLabel="Delete Room"
        description={`Delete Room ${deleting?.number ?? ''}? Rooms with beds or active allocations cannot be deleted.`}
        destructive
        onConfirm={() => { const result = deleteRoom(deleting.id); setDeleting(null); toast[result.ok ? 'success' : 'error'](result.ok ? 'Room deleted' : result.error); }}
        onOpenChange={(open) => !open && setDeleting(null)}
        open={Boolean(deleting)}
        title="Delete room?"
      />
    </div>
  );
}
