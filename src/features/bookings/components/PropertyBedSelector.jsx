import { BedDouble } from 'lucide-react';

import { FormField } from '@/components/forms/FormField';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

export function PropertyBedSelector({ form, roomDomain }) {
  const propertyId = form.watch('propertyId');
  const buildingId = form.watch('buildingId');
  const floorId = form.watch('floorId');
  const roomId = form.watch('roomId');
  const bedId = form.watch('bedId');
  const properties = roomDomain.properties.filter((item) => item.status === 'Active');
  const buildings = roomDomain.buildings.filter((item) => item.propertyId === propertyId && item.status === 'Active');
  const floors = roomDomain.floors.filter((item) => item.buildingId === buildingId && item.status === 'Active');
  const rooms = roomDomain.rooms.filter((item) => item.floorId === floorId && item.status === 'Active');
  const beds = roomDomain.beds.filter((item) =>
    item.roomId === roomId && (item.status === 'Available' || item.id === bedId),
  );
  const selectedBed = roomDomain.beds.find((item) => item.id === bedId);
  const selectedRoom = roomDomain.rooms.find((item) => item.id === roomId);
  const reset = (level) => {
    if (level <= 1) ['buildingId', 'floorId', 'roomId', 'bedId'].forEach((name) => form.setValue(name, ''));
    if (level === 2) ['floorId', 'roomId', 'bedId'].forEach((name) => form.setValue(name, ''));
    if (level === 3) ['roomId', 'bedId'].forEach((name) => form.setValue(name, ''));
    if (level === 4) form.setValue('bedId', '');
  };
  const selectRoom = () => {
    const room = roomDomain.rooms.find((item) => item.id === form.getValues('roomId'));
    if (room) {
      form.setValue('monthlyRent', room.monthlyRent ?? 0);
      form.setValue('securityDeposit', room.securityDeposit ?? 0);
    }
  };
  return (
    <div className="space-y-5 sm:col-span-2">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField as={Select} error={form.formState.errors.propertyId?.message} label="Property" {...form.register('propertyId', { onChange: () => reset(1) })}><option value="">Select property</option>{properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Building" {...form.register('buildingId', { onChange: () => reset(2) })}><option value="">Select building</option>{buildings.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Floor" {...form.register('floorId', { onChange: () => reset(3) })}><option value="">Select floor</option>{floors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Room" {...form.register('roomId', { onChange: () => { reset(4); setTimeout(selectRoom, 0); } })}><option value="">Select room</option>{rooms.map((item) => <option key={item.id} value={item.id}>Room {item.number} · {item.type}</option>)}</FormField>
        <FormField as={Select} className="sm:col-span-2" label="Available Bed" {...form.register('bedId')}><option value="">Select available bed</option>{beds.map((item) => <option key={item.id} value={item.id}>Bed {item.number} · {item.type}</option>)}</FormField>
      </div>
      <Card className="bg-muted/30 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><BedDouble className="size-4 text-primary" />Bed Availability Preview</h3>
        {selectedBed ? <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">{[['Bed', selectedBed.number], ['Room', selectedRoom?.number], ['Type', selectedBed.type], ['Monthly rent', formatCurrency(selectedBed.monthlyRent)], ['Deposit', formatCurrency(selectedBed.securityDeposit)], ['Capacity', selectedRoom?.bedCapacity ?? selectedRoom?.totalBeds]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-0.5 font-medium">{value ?? '—'}</dd></div>)}</dl> : <p className="mt-2 text-xs text-muted-foreground">Choose an eligible available bed to preview its rent and capacity.</p>}
      </Card>
    </div>
  );
}
