import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { useResidentStore } from '@/features/residents/store/residentStore';

import { useBookingStore } from '../store/bookingStore';

const schema = z.object({
  checkInDate: z.string().min(1, 'Check-in date is required'),
  monthlyRent: z.coerce.number().min(0),
  securityDeposit: z.coerce.number().min(0),
});

export function CheckInConversionDialog({ booking, open, onOpenChange }) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { checkInDate: new Date().toISOString().slice(0, 10), monthlyRent: booking.monthlyRent, securityDeposit: booking.securityDeposit } });
  const checkIn = useBookingStore((state) => state.checkInBooking);
  const submit = form.handleSubmit((values) => {
    let residentId = booking.residentId;
    let resident = useResidentStore.getState().getResidentById(residentId);
    if (!resident) {
      const created = useResidentStore.getState().addResident({
        residentId: 'Auto-generated',
        fullName: booking.residentName,
        mobile: booking.residentPhone,
        email: booking.applicantEmail,
        gender: booking.gender,
        occupationType: booking.occupation || 'Other',
        companyOrCollege: booking.companyOrCollege,
        currentCity: booking.currentCity,
        status: 'Reserved',
        propertyId: booking.propertyId,
        buildingId: booking.buildingId,
        floorId: booking.floorId,
        roomId: booking.roomId,
        bedId: booking.bedId,
        checkInDate: values.checkInDate,
        monthlyRent: values.monthlyRent,
        securityDeposit: values.securityDeposit,
      });
      if (!created.ok) return toast.error(created.error);
      resident = created.data;
      residentId = created.data.id;
      useBookingStore.getState().updateBooking(booking.id, { residentId });
    }
    const result = checkIn(booking.id, { ...values, allocationDate: values.checkInDate, residentId });
    if (!result.ok) return toast.error(result.error);
    toast.success('Resident checked in');
    onOpenChange(false);
  });
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogTitle className="text-lg font-semibold">Convert to Resident / Check-in</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">Creates or links the resident, converts the reservation and preserves booking history.</DialogDescription><form className="mt-5 grid gap-4" onSubmit={submit}><FormField as={Input} error={form.formState.errors.checkInDate?.message} label="Check-in Date" required type="date" {...form.register('checkInDate')} /><FormField as={Input} label="Monthly Rent" type="number" {...form.register('monthlyRent')} /><FormField as={Input} label="Security Deposit" type="number" {...form.register('securityDeposit')} /><div className="flex justify-end gap-2"><Button onClick={() => onOpenChange(false)} type="button" variant="secondary">Cancel</Button><Button type="submit">Complete Check-in</Button></div></form></DialogContent></Dialog>;
}
