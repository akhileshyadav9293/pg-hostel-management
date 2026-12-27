import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';

import { useRoomDomain } from '../hooks/useRoomDomain';
import { bedFormSchema } from '../schemas/roomSchema';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function BedForm({ bed }) {
  const [params] = useSearchParams();
  const domain = useRoomDomain();
  const navigate = useNavigate();
  const addBed = useRoomManagementStore((state) => state.addBed);
  const updateBed = useRoomManagementStore((state) => state.updateBed);
  const selectedRoom = domain.rooms.find((room) => room.id === params.get('roomId'));
  const form = useForm({
    resolver: zodResolver(bedFormSchema),
    defaultValues: bed ?? {
      number: selectedRoom ? selectedRoom.totalBeds + 1 : 1,
      code: `BED-${String(domain.beds.length + 1).padStart(3, '0')}`,
      label: '',
      type: 'Single Bed',
      propertyId: selectedRoom?.propertyId ?? '',
      buildingId: selectedRoom?.buildingId ?? '',
      floorId: selectedRoom?.floorId ?? '',
      roomId: selectedRoom?.id ?? '',
      monthlyRent: selectedRoom?.monthlyRent ?? 8000,
      securityDeposit: 10000,
      status: 'Available',
      description: '',
    },
  });
  const roomId = form.watch('roomId');
  const room = domain.rooms.find((item) => item.id === roomId);
  useEffect(() => {
    if (!bed && room) {
      form.setValue('propertyId', room.propertyId);
      form.setValue('buildingId', room.buildingId);
      form.setValue('floorId', room.floorId);
      form.setValue('monthlyRent', room.monthlyRent);
    }
  }, [room, bed, form]);
  const errors = form.formState.errors;
  const reg = (name) => form.register(name);
  const submit = form.handleSubmit((values) => {
    const result = bed ? updateBed(bed.id, values) : addBed(values);
    if (!result.ok) return toast.error(result.error);
    toast.success(bed ? 'Bed updated' : 'Bed created');
    navigate(`/rooms-beds/beds/${result.data.id}`);
  });
  return (
    <form className="space-y-6" noValidate onSubmit={submit}>
      <FormSection number="A" title="Bed Information">
        <FormField as={Input} error={errors.number?.message} label="Bed Number" min="1" required type="number" {...reg('number')} />
        <FormField as={Input} error={errors.code?.message} label="Bed Code" readOnly required {...reg('code')} />
        <FormField as={Select} error={errors.roomId?.message} className="sm:col-span-2" disabled={Boolean(bed)} label="Room" required {...reg('roomId')}>
          <option value="">Select room</option>
          {domain.rooms.map((item) => <option key={item.id} value={item.id}>Room {item.number} · {item.buildingName} · {item.floorName}</option>)}
        </FormField>
        <FormField as={Input} label="Property" readOnly value={domain.propertyMap[form.watch('propertyId')]?.name ?? ''} />
        <FormField as={Input} label="Building" readOnly value={domain.buildingMap[form.watch('buildingId')]?.name ?? ''} />
        <FormField as={Input} label="Floor" readOnly value={domain.floorMap[form.watch('floorId')]?.name ?? ''} />
        <FormField as={Input} label="Bed Label" {...reg('label')} />
        <FormField as={Select} label="Bed Type" {...reg('type')}>{['Single Bed', 'Bunk Bed - Upper', 'Bunk Bed - Lower', 'Double Bed', 'Custom'].map((value) => <option key={value}>{value}</option>)}</FormField>
        <FormField as={Select} label="Bed Status" {...reg('status')}>{['Available', 'Reserved', 'Maintenance', 'Inactive'].map((value) => <option key={value}>{value}</option>)}{bed?.status === 'Occupied' ? <option>Occupied</option> : null}</FormField>
        <FormField as={Input} label="Monthly Rent" min="0" type="number" {...reg('monthlyRent')} />
        <FormField as={Input} label="Security Deposit" min="0" type="number" {...reg('securityDeposit')} />
        <FormField as={Textarea} className="sm:col-span-2" label="Bed Description" {...reg('description')} />
      </FormSection>
      <Card className="flex justify-end gap-2 p-4"><Button onClick={() => navigate('/rooms-beds/beds')} type="button" variant="secondary">Cancel</Button><Button type="submit">{bed ? 'Save Changes' : 'Create Bed'}</Button></Card>
    </form>
  );
}
