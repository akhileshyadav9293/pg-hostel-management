import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

import { useRoomDomain } from '../hooks/useRoomDomain';
import { floorFormSchema } from '../schemas/roomSchema';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function FloorDialog({ floor, open, onOpenChange }) {
  const domain = useRoomDomain();
  const addFloor = useRoomManagementStore((state) => state.addFloor);
  const updateFloor = useRoomManagementStore((state) => state.updateFloor);
  const form = useForm({
    resolver: zodResolver(floorFormSchema),
    defaultValues: floor ?? { propertyId: '', buildingId: '', number: 0, name: 'Ground Floor', description: '', status: 'Active' },
  });
  useEffect(() => {
    if (open) form.reset(floor ?? { propertyId: '', buildingId: '', number: 0, name: 'Ground Floor', description: '', status: 'Active' });
  }, [open, floor, form]);
  const propertyId = form.watch('propertyId');
  const buildings = domain.buildings.filter((building) => !propertyId || building.propertyId === propertyId);
  const errors = form.formState.errors;
  const submit = form.handleSubmit((values) => {
    const result = floor ? updateFloor(floor.id, values) : addFloor(values);
    if (!result.ok) return toast.error(result.error);
    toast.success(floor ? 'Floor updated' : 'Floor added');
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="text-lg font-semibold">{floor ? 'Edit Floor' : 'Add Floor'}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">Use 0 for Ground Floor or a positive level for numbered floors.</DialogDescription>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <FormField as={Select} className="sm:col-span-2" error={errors.propertyId?.message} label="Property" required {...form.register('propertyId')}>
            <option value="">Select property</option>
            {domain.properties.filter((property) => property.status === 'Active').map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
          </FormField>
          <FormField as={Select} className="sm:col-span-2" error={errors.buildingId?.message} label="Building" required {...form.register('buildingId')}>
            <option value="">Select building</option>
            {buildings.map((building) => <option key={building.id} value={building.id}>{building.name}</option>)}
          </FormField>
          <FormField as={Input} error={errors.number?.message} label="Floor Number" min="-1" type="number" required {...form.register('number')} />
          <FormField as={Input} error={errors.name?.message} label="Floor Name" required {...form.register('name')} />
          <FormField as={Select} label="Floor Status" {...form.register('status')}>{['Active', 'Inactive', 'Maintenance'].map((status) => <option key={status}>{status}</option>)}</FormField>
          <FormField as={Textarea} className="sm:col-span-2" label="Description" {...form.register('description')} />
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button onClick={() => onOpenChange(false)} type="button" variant="secondary">Cancel</Button>
            <Button type="submit">{floor ? 'Save Changes' : 'Add Floor'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
