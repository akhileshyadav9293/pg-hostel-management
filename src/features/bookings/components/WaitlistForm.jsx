import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { waitlistInputSchema } from '../schemas/bookingSchemas';
import { useBookingStore } from '../store/bookingStore';

export function WaitlistForm({ entry, open, onOpenChange }) {
  const domain = useRoomDomain();
  const residents = useResidentStore((state) => state.residents);
  const add = useBookingStore((state) => state.addWaitlistEntry);
  const update = useBookingStore((state) => state.updateWaitlist);
  const form = useForm({ resolver: zodResolver(waitlistInputSchema), defaultValues: entry ?? { residentId: '', residentName: '', residentPhone: '', applicantEmail: '', propertyId: '', buildingId: '', floorId: '', roomId: '', bedId: '', preferredGender: 'Any', preferredRoomType: 'Any', preferredCheckInDate: '', preferredCheckOutDate: '', budgetMin: 0, budgetMax: 0, priority: 1, notes: '', status: 'Waiting' } });
  const submit = form.handleSubmit((values) => {
    const result = entry ? update(entry.id, values) : add(values);
    if (!result.ok) return toast.error(result.error);
    toast.success(entry ? 'Waitlist entry updated' : 'Added to waitlist');
    onOpenChange(false);
  });
  const propertyId = form.watch('propertyId');
  const buildings = domain.buildings.filter((item) => item.propertyId === propertyId);
  const buildingId = form.watch('buildingId');
  const floors = domain.floors.filter((item) => item.buildingId === buildingId);
  const floorId = form.watch('floorId');
  const rooms = domain.rooms.filter((item) => item.floorId === floorId);
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-xl"><DialogTitle className="text-lg font-semibold">{entry ? 'Edit Waitlist Entry' : 'Add to Waitlist'}</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">No bed is reserved for waitlist applicants.</DialogDescription><form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}><FormField as={Select} className="sm:col-span-2" label="Applicant / Resident" onChange={(event) => { const resident = residents.find((item) => item.id === event.target.value); form.setValue('residentId', resident?.id ?? ''); form.setValue('residentName', resident?.fullName ?? ''); form.setValue('residentPhone', resident?.mobile ?? ''); form.setValue('applicantEmail', resident?.email ?? ''); }} value={form.watch('residentId')}><option value="">Select resident</option>{residents.filter((resident) => !['Blacklisted', 'Inactive'].includes(resident.status)).map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.mobile}</option>)}</FormField><FormField as={Input} error={form.formState.errors.residentName?.message} label="Applicant Name" {...form.register('residentName')} /><FormField as={Input} error={form.formState.errors.residentPhone?.message} label="Mobile Number" {...form.register('residentPhone')} /><FormField as={Input} label="Email" {...form.register('applicantEmail')} /><FormField as={Select} label="Preferred Gender" {...form.register('preferredGender')}>{['Male', 'Female', 'Mixed', 'Any'].map((item) => <option key={item}>{item}</option>)}</FormField><FormField as={Select} label="Preferred Property" {...form.register('propertyId')}><option value="">Select property</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField><FormField as={Select} label="Preferred Room Type" {...form.register('preferredRoomType')}>{['Single', 'Twin Sharing', 'Triple Sharing', 'Quad Sharing', 'Dormitory', 'Any'].map((item) => <option key={item}>{item}</option>)}</FormField><FormField as={Select} label="Building" {...form.register('buildingId')}><option value="">Any building</option>{buildings.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField><FormField as={Select} label="Floor" {...form.register('floorId')}><option value="">Any floor</option>{floors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField><FormField as={Select} label="Preferred Room" {...form.register('roomId')}><option value="">Any room</option>{rooms.map((item) => <option key={item.id} value={item.id}>Room {item.number} · {item.type}</option>)}</FormField><FormField as={Input} label="Expected Check-in" type="date" {...form.register('preferredCheckInDate')} /><FormField as={Input} label="Expected Check-out" type="date" {...form.register('preferredCheckOutDate')} /><FormField as={Input} label="Budget From" type="number" min="0" {...form.register('budgetMin')} /><FormField as={Input} label="Budget To" type="number" min="0" {...form.register('budgetMax')} /><FormField as={Select} label="Priority" {...form.register('priority')}>{[1, 2, 3].map((item) => <option key={item} value={item}>{item}</option>)}</FormField><FormField as={Textarea} className="sm:col-span-2" label="Notes" {...form.register('notes')} /><div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => onOpenChange(false)} type="button" variant="secondary">Cancel</Button><Button type="submit">{entry ? 'Save Changes' : 'Add to Waitlist'}</Button></div></form></DialogContent></Dialog>;
}
