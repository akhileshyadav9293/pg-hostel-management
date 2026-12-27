import { Download, Plus, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';
import { csvEscape } from '@/features/residents/utils/residentHelpers';

import { CheckInTable } from '../components/CheckInTable';
import { OperationsFilters } from '../components/OperationsFilters';
import { OperationsNav } from '../components/OperationsNav';
import { useOperationList } from '../hooks/useOperationList';
import { useOperationsData } from '../hooks/useOperationsData';

export function CheckInsPage() {
  const data = useOperationsData();
  const controls = useOperationList(data.checkIns, data.roomDomain, 'checkInDate');
  const buildings = data.roomDomain.buildings.filter((item) => !controls.filters.propertyId || controls.filters.propertyId === 'all' || item.propertyId === controls.filters.propertyId);
  const exportRows = () => {
    const rows = [['Check-in ID', 'Resident ID', 'Resident', 'Property', 'Room', 'Bed', 'Date', 'Time', 'Status'], ...controls.filtered.map((item) => [item.id, item.residentId, item.residentName, data.roomDomain.properties.find((property) => property.id === item.propertyId)?.name, data.roomDomain.rooms.find((room) => room.id === item.roomId)?.number, data.roomDomain.beds.find((bed) => bed.id === item.bedId)?.number, item.checkInDate, item.checkInTime, item.status])];
    const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'check-ins.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 0); toast.success('Check-ins exported');
  };
  return <div className="mx-auto max-w-[1600px] space-y-6"><OperationsNav /><PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => toast.success('Check-ins refreshed')} variant="secondary"><RefreshCw />Refresh</Button><Button onClick={exportRows} variant="secondary"><Download />Export CSV</Button><Button asChild><Link to="/check-in-out/check-in/add"><Plus />New Check-in</Link></Button></div>} description="Resident arrivals, verification, handover and allocation." title="Check-ins" /><OperationsFilters buildings={buildings} clear={controls.clear} filters={controls.filters} label="check-in" onSearch={controls.setSearch} properties={data.roomDomain.properties} search={controls.search} setFilter={controls.setFilter} statuses={['Scheduled', 'Completed', 'Cancelled']} /><CheckInTable pagination={controls.pagination} records={controls.rows} roomDomain={data.roomDomain} /></div>;
}
