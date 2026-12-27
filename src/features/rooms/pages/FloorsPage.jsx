import { Eye, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';

import { DirectoryFilterBar } from '../components/DirectoryFilterBar';
import { FloorDialog } from '../components/FloorDialog';
import { FloorSummaryDialog } from '../components/FloorSummaryDialog';
import { OccupancyBar } from '../components/OccupancyBar';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useDirectory } from '../hooks/useDirectory';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';
import { deriveFloor } from '../utils/roomUtils';

export function FloorsPage() {
  const domain = useRoomDomain();
  const deleteFloor = useRoomManagementStore((state) => state.deleteFloor);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const floors = domain.floors.map((floor) => ({ ...deriveFloor(floor, domain.domain), buildingName: floor.buildingName, propertyName: floor.propertyName }));
  const directory = useDirectory(floors);
  const openEdit = (floor) => { setEditing(floor); setFormOpen(true); };
  const columns = [
    { key: 'name', header: 'Floor', render: (_, floor) => <div><p className="font-medium">{floor.name}</p><p className="text-xs text-muted-foreground">Floor {floor.number}</p></div> },
    { key: 'buildingName', header: 'Building' },
    { key: 'propertyName', header: 'Property' },
    { key: 'totalRooms', header: 'Total Rooms' },
    { key: 'totalBeds', header: 'Total Beds' },
    { key: 'occupancyRate', header: 'Occupancy', render: (_, floor) => <OccupancyBar occupied={floor.occupiedBeds} total={floor.totalBeds} /> },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, floor) => <div className="flex"><Button aria-label={`View ${floor.name}`} onClick={() => setViewing(floor)} size="icon" variant="ghost"><Eye /></Button><Button aria-label={`Edit ${floor.name}`} onClick={() => openEdit(floor)} size="icon" variant="ghost"><Pencil /></Button><Button aria-label={`Delete ${floor.name}`} onClick={() => setDeleting(floor)} size="sm" variant="ghost">Delete</Button></div> },
  ];
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader description="Building levels and their room/bed capacity." title="Floors" />
      <div className="flex justify-end"><Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Add Floor</Button></div>
      <DirectoryFilterBar
        clear={directory.clear}
        filters={[
          { key: 'propertyId', label: 'Property', value: directory.filters.propertyId ?? 'all', options: [{ label: 'All properties', value: 'all' }, ...domain.properties.map((property) => ({ label: property.name, value: property.id }))] },
          { key: 'buildingId', label: 'Building', value: directory.filters.buildingId ?? 'all', options: [{ label: 'All buildings', value: 'all' }, ...domain.buildings.map((building) => ({ label: building.name, value: building.id }))] },
        ]}
        onFilter={directory.setFilter}
        onSearch={directory.setSearch}
        placeholder="Search floor or building"
        search={directory.search}
      />
      <DataTable caption="Floors" columns={columns} data={directory.rows} emptyState={{ title: 'No floors found', description: 'Try changing the filters.' }} getRowId={(floor) => floor.id} pagination={directory.pagination} />
      <FloorDialog floor={editing} onOpenChange={setFormOpen} open={formOpen} />
      <FloorSummaryDialog floor={viewing} onOpenChange={(open) => !open && setViewing(null)} open={Boolean(viewing)} />
      <ConfirmDialog
        description={`Delete ${deleting?.name ?? 'this floor'}? Floors with rooms cannot be deleted.`}
        destructive
        onConfirm={() => { const result = deleteFloor(deleting.id); setDeleting(null); toast[result.ok ? 'success' : 'error'](result.ok ? 'Floor deleted' : result.error); }}
        onOpenChange={(open) => !open && setDeleting(null)}
        open={Boolean(deleting)}
        title="Delete floor?"
        confirmLabel="Delete Floor"
      />
    </div>
  );
}
