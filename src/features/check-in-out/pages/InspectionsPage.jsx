import { Plus, Printer } from 'lucide-react';
import { useState } from 'react';

import { CommonModal } from '@/components/common/CommonModal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { toast } from 'sonner';

import { OperationsNav } from '../components/OperationsNav';
import { useOperationsData } from '../hooks/useOperationsData';
import { useCheckInOutStore } from '../store/checkInOutStore';

export function InspectionsPage() {
  const data = useOperationsData();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [newOpen, setNewOpen] = useState(false);
  const [residentId, setResidentId] = useState('');
  const [type, setType] = useState('Routine Inspection');
  const [remarks, setRemarks] = useState('');
  const addInspection = useCheckInOutStore((state) => state.addInspection);
  const query = search.toLowerCase();
  const rows = data.inspections.filter((item) => !query || `${item.id} ${item.residentName} ${item.type}`.toLowerCase().includes(query));
  const columns = [
    { key: 'id', header: 'Inspection ID', render: (value) => <span className="font-mono text-xs">{value}</span> },
    { key: 'residentName', header: 'Resident' },
    { key: 'propertyId', header: 'Property', render: (value) => data.roomDomain.properties.find((item) => item.id === value)?.name ?? '—' },
    { key: 'roomId', header: 'Room', render: (value) => data.roomDomain.rooms.find((item) => item.id === value)?.number ?? '—' },
    { key: 'type', header: 'Inspection Type' },
    { key: 'inspectionDate', header: 'Date', render: (value) => formatDate(value) },
    { key: 'overallCondition', header: 'Condition' },
    { key: 'damageCost', header: 'Damage Items', render: (_, row) => `${row.items.filter((item) => item.damageFound).length} · ₹${row.damageCost}` },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <div className="flex"><Button onClick={() => setSelected(row)} size="sm" variant="ghost">View</Button><Button aria-label={`Print ${row.id}`} onClick={() => window.print()} size="icon" variant="ghost"><Printer /></Button></div> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><OperationsNav /><PageHeader actions={<Button onClick={() => setNewOpen(true)}><Plus />Add Inspection</Button>} description="Unified check-in and check-out inspection history." title="Room Inspections" /><div className="max-w-sm"><SearchInput onChange={(event) => setSearch(event.target.value)} placeholder="Search inspection, resident or type" value={search} /></div><DataTable caption="Inspections" columns={columns} data={rows.slice(0, 20)} emptyState={{ title: 'No inspections' }} getRowId={(row) => row.id} /><CommonModal onOpenChange={(open) => !open && setSelected(null)} open={Boolean(selected)} title={selected?.id ?? 'Inspection'} description={selected?.residentName ?? ''}>{selected ? <div className="space-y-3">{selected.items.map((item) => <div className="rounded-lg border border-border p-3" key={item.id}><p className="text-sm font-medium">{item.area} · {item.condition}</p><p className="text-xs text-muted-foreground">{item.notes}</p></div>)}</div> : null}</CommonModal><CommonModal onOpenChange={setNewOpen} open={newOpen} title="Add Routine Inspection"><div className="space-y-4"><Select aria-label="Resident" onChange={(event) => setResidentId(event.target.value)} value={residentId}><option value="">Select resident</option>{data.residents.map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName}</option>)}</Select><Input aria-label="Inspection type" readOnly value={type} /><Textarea aria-label="Inspection remarks" onChange={(event) => setRemarks(event.target.value)} placeholder="Remarks" value={remarks} /><Button className="w-full" onClick={() => { const resident = data.residents.find((item) => item.id === residentId); const checkIn = data.checkIns.find((item) => item.residentId === residentId); if (!resident || !checkIn) return toast.error('Select a resident with a valid check-in.'); const result = addInspection({ checkInId: checkIn.id, checkOutId: '', ...Object.fromEntries(['propertyId', 'buildingId', 'floorId', 'roomId', 'bedId'].map((field) => [field, checkIn[field]])), residentId, residentName: resident.fullName, type: 'Check-In', inspectionDate: new Date().toISOString().slice(0, 10), inspectedBy: 'Property Manager', status: 'Pending', overallCondition: 'Good', roomCondition: 'Good', furnitureCondition: 'Good', electricalCondition: 'Good', plumbingCondition: 'Good', cleanlinessCondition: 'Good', items: [{ id: `routine-${Date.now()}`, area: 'Routine', condition: 'Good', damageFound: false, estimatedCost: 0, notes: remarks }], damageCost: 0, notes: remarks, photos: [] }); if (!result.ok) toast.error(result.error); else { toast.success('Inspection added'); setNewOpen(false); } }}>Save Inspection</Button></div></CommonModal></div>;
}
