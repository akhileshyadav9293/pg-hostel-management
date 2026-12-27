import { Download, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { csvEscape } from '@/features/residents/utils/residentHelpers';

import { CheckOutTable } from '../components/CheckOutTable';
import { OperationsFilters } from '../components/OperationsFilters';
import { OperationsNav } from '../components/OperationsNav';
import { useOperationList } from '../hooks/useOperationList';
import { useOperationsData } from '../hooks/useOperationsData';

export function CheckOutsPage() {
  const data = useOperationsData();
  const controls = useOperationList(data.checkOuts, data.roomDomain, 'checkOutDate');
  const buildings = data.roomDomain.buildings.filter((item) => !controls.filters.propertyId || controls.filters.propertyId === 'all' || item.propertyId === controls.filters.propertyId);
  const exportRows = () => {
    const rows = [['Check-out ID', 'Resident', 'Property', 'Room', 'Bed', 'Expected Date', 'Actual Date', 'Status'], ...controls.filtered.map((item) => [item.id, item.residentName, data.roomDomain.properties.find((property) => property.id === item.propertyId)?.name, data.roomDomain.rooms.find((room) => room.id === item.roomId)?.number, data.roomDomain.beds.find((bed) => bed.id === item.bedId)?.number, item.expectedCheckOutDate, item.checkOutDate, item.status])];
    const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'check-outs.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 0); toast.success('Check-outs exported');
  };
  return <div className="mx-auto max-w-[1600px] space-y-6"><OperationsNav /><PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={exportRows} variant="secondary"><Download />Export CSV</Button><Button asChild><Link to="/check-in-out/check-out/add"><Plus />New Check-out</Link></Button></div>} description="Checkout requests, inspection, settlement readiness and bed release." title="Check-outs" /><OperationsFilters buildings={buildings} clear={controls.clear} filters={controls.filters} label="check-out" onSearch={controls.setSearch} properties={data.roomDomain.properties} search={controls.search} setFilter={controls.setFilter} statuses={['Scheduled', 'Inspected', 'Completed', 'Cancelled']} /><CheckOutTable inspections={data.inspections} pagination={controls.pagination} records={controls.rows} roomDomain={data.roomDomain} /></div>;
}
