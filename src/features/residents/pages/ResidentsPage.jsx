import { Download, Plus, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Button } from '@/components/ui/Button';

import { ResidentCards } from '../components/ResidentCard';
import { ResidentFilters } from '../components/ResidentFilters';
import { ResidentStats } from '../components/ResidentStats';
import { ResidentTable } from '../components/ResidentTable';
import { useResidentFilters } from '../hooks/useResidentFilters';
import { useResidents } from '../hooks/useResidents';
import { downloadResidentsCsv } from '../services/residentService';
import { useResidentStore } from '../store/residentStore';

export function ResidentsPage() {
  const { residents, roomDomain } = useResidents();
  const refresh = useResidentStore((state) => state.refresh);
  const controls = useResidentFilters(residents, roomDomain);
  const buildings = roomDomain.buildings.filter((item) => !controls.filters.propertyId || controls.filters.propertyId === 'all' || item.propertyId === controls.filters.propertyId);
  const floors = roomDomain.floors.filter((item) => !controls.filters.buildingId || controls.filters.buildingId === 'all' || item.buildingId === controls.filters.buildingId);
  const rooms = roomDomain.rooms.filter((item) => !controls.filters.floorId || controls.filters.floorId === 'all' || item.floorId === controls.filters.floorId);
  const availableBeds = roomDomain.beds.filter((bed) => bed.status === 'Available').length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <PageHeader
        actions={<div className="flex max-w-full flex-wrap gap-2"><Button onClick={() => { refresh?.(); toast.success('Resident data refreshed'); }} size="sm" variant="secondary"><RefreshCw /> Refresh</Button><Button onClick={() => { downloadResidentsCsv(controls.filtered, roomDomain); toast.success('Residents exported'); }} size="sm" variant="secondary"><Download /> Export CSV</Button><Button asChild><Link to="/residents/add"><Plus /> Add Resident</Link></Button></div>}
        description="Profiles, allocation, status and resident history across your portfolio."
        title="Residents"
      />
      <ResidentStats availableBeds={availableBeds} residents={residents} />
      <ResidentFilters buildings={buildings} controls={controls} floors={floors} properties={roomDomain.properties} roomDomain={roomDomain} rooms={rooms} />
      <div
        aria-live="polite"
        className="ui-view-enter space-y-5"
        key={`${controls.view}-${controls.pagination.page}`}
      >
        {controls.view === 'grid' ? <><ResidentCards residents={controls.rows} roomDomain={roomDomain} /><div className="overflow-hidden rounded-xl border border-border bg-card"><Pagination {...controls.pagination} /></div></> : <ResidentTable pagination={controls.pagination} residents={controls.rows} roomDomain={roomDomain} />}
      </div>
    </div>
  );
}
