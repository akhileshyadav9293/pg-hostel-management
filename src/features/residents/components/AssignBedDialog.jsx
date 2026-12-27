import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { assignmentFormSchema } from '../schemas/residentSchema';
import { useResidentStore } from '../store/residentStore';

export function AssignBedDialog({ resident, open, onOpenChange, mode = 'assign' }) {
  const domain = useRoomDomain();
  const assignBed = useResidentStore((state) => state.assignBed);
  const changeBed = useResidentStore((state) => state.changeBed);
  const form = useForm({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      propertyId: '',
      buildingId: '',
      floorId: '',
      roomId: '',
      bedId: '',
      allocationDate: new Date().toISOString().slice(0, 10),
      expectedVacatingDate: resident?.expectedCheckOutDate ?? '',
      monthlyRent: resident?.monthlyRent ?? 0,
      securityDeposit: resident?.securityDeposit ?? 0,
      reason: '',
    },
  });
  const propertyId = form.watch('propertyId');
  const buildingId = form.watch('buildingId');
  const floorId = form.watch('floorId');
  const roomId = form.watch('roomId');
  const buildings = domain.buildings.filter((item) => item.propertyId === propertyId && item.status === 'Active');
  const floors = domain.floors.filter((item) => item.buildingId === buildingId && item.status === 'Active');
  const rooms = domain.rooms.filter((item) => item.floorId === floorId && item.status === 'Active');
  const beds = domain.beds.filter((item) => item.roomId === roomId && item.status === 'Available');
  const submit = form.handleSubmit((values) => {
    const result = mode === 'change'
      ? changeBed(resident.id, values.bedId, { ...values, changeDate: values.allocationDate })
      : assignBed(resident.id, values.bedId, values);
    if (!result.ok) return toast.error(mode === 'change' ? 'Bed change failed' : 'Bed assignment failed', { description: result.error });
    toast.success(mode === 'change' ? 'Bed changed' : 'Bed assigned');
    onOpenChange(false);
  });
  const reset = (level) => {
    if (level <= 1) ['buildingId', 'floorId', 'roomId', 'bedId'].forEach((name) => form.setValue(name, ''));
    if (level === 2) ['floorId', 'roomId', 'bedId'].forEach((name) => form.setValue(name, ''));
    if (level === 3) ['roomId', 'bedId'].forEach((name) => form.setValue(name, ''));
    if (level === 4) form.setValue('bedId', '');
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="text-lg font-semibold">{mode === 'change' ? 'Change Resident Bed' : 'Assign Bed'}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">{resident?.fullName} · only eligible available beds are shown.</DialogDescription>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <FormField as={Select} label="Property" {...form.register('propertyId', { onChange: () => reset(1) })}><option value="">Select property</option>{domain.properties.filter((item) => item.status === 'Active').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
          <FormField as={Select} label="Building" {...form.register('buildingId', { onChange: () => reset(2) })}><option value="">Select building</option>{buildings.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
          <FormField as={Select} label="Floor" {...form.register('floorId', { onChange: () => reset(3) })}><option value="">Select floor</option>{floors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
          <FormField as={Select} label="Room" {...form.register('roomId', { onChange: () => reset(4) })}><option value="">Select room</option>{rooms.map((item) => <option key={item.id} value={item.id}>Room {item.number}</option>)}</FormField>
          <FormField as={Select} className="sm:col-span-2" error={form.formState.errors.bedId?.message} label="Available Bed" {...form.register('bedId')}><option value="">Select bed</option>{beds.map((item) => <option key={item.id} value={item.id}>Bed {item.number}</option>)}</FormField>
          <FormField as={Input} label={mode === 'change' ? 'Change Date' : 'Allocation Date'} type="date" {...form.register('allocationDate')} />
          <FormField as={Input} label="Expected Vacating Date" type="date" {...form.register('expectedVacatingDate')} />
          <FormField as={Input} label="Monthly Rent" type="number" min="0" {...form.register('monthlyRent')} />
          <FormField as={Input} label="Security Deposit" type="number" min="0" {...form.register('securityDeposit')} />
          {mode === 'change' ? <FormField as={Textarea} className="sm:col-span-2" label="Reason for Change" {...form.register('reason')} /> : null}
          <div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => onOpenChange(false)} type="button" variant="secondary">Cancel</Button><Button type="submit">{mode === 'change' ? 'Change Bed' : 'Assign Bed'}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
