import { Building2, Eye, Pencil } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

import { DirectoryFilterBar } from '../components/DirectoryFilterBar';
import { OccupancyBar } from '../components/OccupancyBar';
import { RecordActions } from '../components/RecordActions';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useDirectory } from '../hooks/useDirectory';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';
import { deriveBuilding } from '../utils/roomUtils';
import { nextCode } from '../utils/roomDashboard';

export function BuildingsPage() {
  const navigate = useNavigate();
  const domain = useRoomDomain();
  const deleteBuilding = useRoomManagementStore((state) => state.deleteBuilding);
  const updateBuilding = useRoomManagementStore((state) => state.updateBuilding);
  const addBuilding = useRoomManagementStore((state) => state.addBuilding);
  const buildings = domain.buildings.map((building) => ({ ...deriveBuilding(building, domain.domain), propertyName: building.propertyName }));
  const directory = useDirectory(buildings);
  const filters = [
    { key: 'propertyId', label: 'Property', value: directory.filters.propertyId ?? 'all', options: [{ label: 'All properties', value: 'all' }, ...domain.properties.map((property) => ({ label: property.name, value: property.id }))] },
    { key: 'status', label: 'Status', value: directory.filters.status ?? 'all', options: [{ label: 'All statuses', value: 'all' }, ...['Active', 'Inactive', 'Maintenance']] },
    { key: 'sort', label: 'Sort', value: directory.sort, options: [{ label: 'Name', value: 'name' }, { label: 'Occupancy', value: 'occupancy' }, { label: 'Newest', value: 'newest' }] },
  ];
  const setFilter = (key, value) => key === 'sort' ? directory.setSort(value) : directory.setFilter(key, value);
  const duplicate = (building) => {
    const result = addBuilding({ ...building, id: undefined, floors: building.floors.length || 1, code: nextCode('BLD', buildings), name: `${building.name} Copy`, status: 'Inactive' });
    if (!result.ok) return toast.error(result.error);
    toast.success('Building duplicated');
    navigate(`/rooms-beds/buildings/${result.data.id}/edit`);
  };
  const columns = [
    { key: 'image', header: 'Building', render: (_, building) => <div className="flex min-w-56 items-center gap-3"><div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary"><Building2 className="size-5" /></div><div><Link className="font-medium hover:text-primary" to={`/rooms-beds/buildings/${building.id}`}>{building.name}</Link><p className="font-mono text-[11px] text-muted-foreground">{building.code}</p></div></div> },
    { key: 'propertyName', header: 'Property' },
    { key: 'floors', header: 'Floors', render: (value) => value?.length ?? 0 },
    { key: 'totalRooms', header: 'Rooms' },
    { key: 'totalBeds', header: 'Beds' },
    { key: 'occupancyRate', header: 'Occupancy', render: (_, building) => <OccupancyBar occupied={building.occupiedBeds} total={building.totalBeds} /> },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, building) => <div className="flex gap-1"><Button asChild aria-label={`View ${building.name}`} size="icon" variant="ghost"><Link to={`/rooms-beds/buildings/${building.id}`}><Eye /></Link></Button><Button asChild aria-label={`Edit ${building.name}`} size="icon" variant="ghost"><Link to={`/rooms-beds/buildings/${building.id}/edit`}><Pencil /></Link></Button><RecordActions editPath={`/rooms-beds/buildings/${building.id}/edit`} name={building.name} onDelete={() => deleteBuilding(building.id)} onDuplicate={() => duplicate(building)} onStatus={() => { const result = updateBuilding(building.id, { status: building.status === 'Active' ? 'Inactive' : 'Active' }); toast[result.ok ? 'success' : 'error'](result.ok ? 'Building status updated' : result.error); }} status={building.status} /></div> },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader addLabel="Add Building" addTo="/rooms-beds/buildings/add" description="Manage property blocks, floors and operational status." title="Buildings" />
      <DirectoryFilterBar clear={directory.clear} filters={filters} onFilter={setFilter} onSearch={directory.setSearch} placeholder="Search building name or code" search={directory.search} />
      {directory.rows.length ? <DataTable columns={columns} data={directory.rows} getRowId={(row) => row.id} pagination={directory.pagination} caption="Buildings" /> : <Card><EmptyState description="Try changing the filters or add a building." title="No buildings found" /></Card>}
    </div>
  );
}
