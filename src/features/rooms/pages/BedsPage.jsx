import { Eye, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { AllocateBedDialog } from '../components/AllocateBedDialog';
import { BedDetailDrawer } from '../components/BedDetailDrawer';
import { BedLayout } from '../components/BedLayout';
import { BedStatusLegend } from '../components/BedStatusLegend';
import { DirectoryFilterBar } from '../components/DirectoryFilterBar';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useDirectory } from '../hooks/useDirectory';
import { useRoomDomain } from '../hooks/useRoomDomain';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function BedsPage() {
  const domain = useRoomDomain();
  const directory = useDirectory(domain.beds, 25);
  const assignBed = useRoomManagementStore((state) => state.assignBed);
  const releaseBed = useRoomManagementStore((state) => state.releaseBed);
  const reserveBed = useRoomManagementStore((state) => state.reserveBed);
  const markBedForMaintenance = useRoomManagementStore((state) => state.markBedForMaintenance);
  const updateBedStatus = useRoomManagementStore((state) => state.updateBedStatus);
  const deleteBed = useRoomManagementStore((state) => state.deleteBed);
  const [selected, setSelected] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const filters = [
    { key: 'propertyId', label: 'Property', value: directory.filters.propertyId ?? 'all', options: [{ label: 'All properties', value: 'all' }, ...domain.properties.map((item) => ({ label: item.name, value: item.id }))] },
    { key: 'buildingId', label: 'Building', value: directory.filters.buildingId ?? 'all', options: [{ label: 'All buildings', value: 'all' }, ...domain.buildings.map((item) => ({ label: item.name, value: item.id }))] },
    { key: 'status', label: 'Bed status', value: directory.filters.status ?? 'all', options: [{ label: 'All statuses', value: 'all' }, 'Available', 'Occupied', 'Reserved', 'Maintenance', 'Inactive'] },
  ];
  const run = (action, bed) => {
    const result = action(bed.id);
    toast[result.ok ? 'success' : 'error'](result.ok ? 'Bed updated' : result.error);
    setSelected(null);
  };
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <RoomsBedsHeader addLabel="Add Bed" addTo="/rooms-beds/beds/add" description="Individual bed inventory, allocation and maintenance." title="Beds" />
      <DirectoryFilterBar clear={directory.clear} filters={filters} onFilter={directory.setFilter} onSearch={directory.setSearch} placeholder="Search bed, room or resident" search={directory.search} />
      <BedStatusLegend />
      <BedLayout beds={directory.filtered} onSelect={setSelected} />
      <BedDetailDrawer bed={selected} building={domain.buildingMap[selected?.buildingId]} floor={domain.floorMap[selected?.floorId]} onAssign={(bed) => { setAssigning(bed); setSelected(null); }} onClose={() => setSelected(null)} onMaintenance={(bed) => run(markBedForMaintenance, bed)} onRelease={(bed) => run(releaseBed, bed)} onReserve={(bed) => run(bed.status === 'Reserved' ? reserveBed : (id) => updateBedStatus(id, 'Available'), bed)} open={Boolean(selected)} property={domain.propertyMap[selected?.propertyId]} room={domain.roomMap[selected?.roomId]} />
      <AllocateBedDialog bed={assigning} onAssign={assignBed} onOpenChange={(open) => !open && setAssigning(null)} open={Boolean(assigning)} />
      <ConfirmDialog description="Occupied beds and beds with allocation history cannot be deleted." destructive onConfirm={() => { const result = deleteBed(deleting.id); setDeleting(null); toast[result.ok ? 'success' : 'error'](result.ok ? 'Bed deleted' : result.error); }} onOpenChange={(open) => !open && setDeleting(null)} open={Boolean(deleting)} title="Delete bed?" confirmLabel="Delete Bed" />
    </div>
  );
}
