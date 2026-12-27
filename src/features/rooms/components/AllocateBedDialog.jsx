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

import { useResidentStore } from '@/features/residents/store/residentStore';
import { allocationSchema } from '../schemas/roomManagementSchemas';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function AllocateBedDialog({ bed, open, onOpenChange, onAssign }) {
  const form = useForm({
    resolver: zodResolver(allocationSchema),
    defaultValues: {
      residentId: '',
      allocationDate: new Date().toISOString().slice(0, 10),
      expectedVacatingDate: '',
      monthlyRent: bed?.monthlyRent ?? 0,
      securityDeposit: bed?.securityDeposit ?? 0,
      notes: '',
    },
  });
  useEffect(() => {
    if (open && bed) {
      form.reset({
        residentId: '',
        allocationDate: new Date().toISOString().slice(0, 10),
        expectedVacatingDate: '',
        monthlyRent: bed.monthlyRent ?? 0,
        securityDeposit: bed.securityDeposit ?? 0,
        notes: '',
      });
    }
  }, [open, bed, form]);
  const errors = form.formState.errors;
  const allocations = useRoomManagementStore((state) => state.allocations);
  const allocatedResidentIds = new Set(
    allocations.filter((allocation) => allocation.status === 'Active').map((allocation) => allocation.residentId),
  );
  const residents = useResidentStore((state) => state.residents);
  const availableResidents = residents.filter(
    (resident) =>
      !['Blacklisted', 'Inactive'].includes(resident.status) &&
      resident.status !== 'Reserved' &&
      !allocatedResidentIds.has(resident.id),
  );

  const submit = form.handleSubmit((values) => {
    const resident = residents.find((item) => item.id === values.residentId);
    const result = useResidentStore.getState().assignBed(
      resident.id,
      bed.id,
      values,
    );
    if (!result?.ok) return toast.error('Bed could not be allocated', { description: result?.error });
    toast.success(`${resident.fullName} assigned to bed ${bed.bedNumber ?? bed.number}`);
    form.reset();
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle className="text-lg font-semibold">Assign Bed to Resident</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">Select an existing resident from the centralized resident directory.</DialogDescription>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <FormField
            as={Select}
            className="sm:col-span-2"
            error={errors.residentId?.message}
            inputRef={form.register('residentId').ref}
            label="Resident"
            required
            {...form.register('residentId')}
          >
            <option value="">Select resident</option>
            {availableResidents.map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.mobile}</option>)}
          </FormField>
          <FormField as={Input} error={errors.allocationDate?.message} label="Allocation Date" required type="date" {...form.register('allocationDate')} />
          <FormField as={Input} error={errors.expectedVacatingDate?.message} label="Expected Vacating Date" type="date" {...form.register('expectedVacatingDate')} />
          <FormField as={Input} error={errors.monthlyRent?.message} label="Monthly Rent" min="0" required type="number" {...form.register('monthlyRent')} />
          <FormField as={Input} error={errors.securityDeposit?.message} label="Security Deposit" min="0" type="number" {...form.register('securityDeposit')} />
          <FormField as={Textarea} className="sm:col-span-2" error={errors.notes?.message} label="Allocation Notes" {...form.register('notes')} />
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button onClick={() => onOpenChange(false)} type="button" variant="secondary">Cancel</Button>
            <Button type="submit">Assign bed</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
