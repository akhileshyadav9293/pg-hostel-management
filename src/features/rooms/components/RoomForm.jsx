import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';
import { PropertyImagePicker } from '@/features/properties/components/PropertyImagePicker';

import { useRoomDomain } from '../hooks/useRoomDomain';
import { roomFormSchema } from '../schemas/roomSchema';
import { useRoomManagementStore } from '../store/roomManagementStore';
import { nextCode } from '../utils/roomDashboard';

const categories = ['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing', 'Five Sharing', 'Dormitory', 'Custom Capacity'];
const facilities = ['AC', 'Non-AC', 'Attached Bathroom', 'Balcony', 'Wardrobe', 'Study Table', 'Wi-Fi', 'Fan', 'Refrigerator', 'Television'];

export function RoomForm({ room }) {
  const domain = useRoomDomain();
  const navigate = useNavigate();
  const addRoom = useRoomManagementStore((state) => state.addRoom);
  const updateRoom = useRoomManagementStore((state) => state.updateRoom);
  const form = useForm({
    resolver: zodResolver(roomFormSchema),
    defaultValues: room ?? {
      number: '', name: '', code: nextCode('RM', domain.rooms), propertyId: '', buildingId: '', floorId: '',
      category: 'Double Sharing', type: 'Twin Sharing', description: '', status: 'Active',
      bedCapacity: 2, bedConfiguration: 'Two standard beds', roomSize: '', attachedBathroom: false, balcony: false,
      monthlyRent: 8000, securityDeposit: 10000, bookingAmount: 2000, electricityCharges: 0, maintenanceCharges: 500,
      amenities: [], notes: '', internalRemarks: '', coverImage: '', galleryImages: [],
    },
  });
  const errors = form.formState.errors;
  const propertyId = form.watch('propertyId');
  const buildingId = form.watch('buildingId');
  const buildings = domain.buildings.filter((item) => !propertyId || item.propertyId === propertyId);
  const floors = domain.floors.filter((item) => !buildingId || item.buildingId === buildingId);
  const reg = (name) => form.register(name);
  const submit = form.handleSubmit((values) => {
    const result = room ? updateRoom(room.id, values) : addRoom(values);
    if (!result.ok) return toast.error(result.error);
    toast.success(room ? 'Room updated' : 'Room created');
    navigate(`/rooms-beds/rooms/${result.data.id}`);
  });
  return (
    <form className="space-y-6" noValidate onSubmit={submit}>
      <FormSection number="A" title="Basic Information">
        <FormField as={Input} error={errors.number?.message} label="Room Number" required {...reg('number')} />
        <FormField as={Input} label="Room Name" {...reg('name')} />
        <FormField as={Input} error={errors.code?.message} label="Room Code" readOnly required {...reg('code')} />
        <FormField as={Select} error={errors.propertyId?.message} label="Property" required {...reg('propertyId')}><option value="">Select property</option>{domain.properties.filter((item) => item.status === 'Active').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} error={errors.buildingId?.message} label="Building" required {...reg('buildingId')}><option value="">Select building</option>{buildings.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} error={errors.floorId?.message} label="Floor" required {...reg('floorId')}><option value="">Select floor</option>{floors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Room Category" {...reg('category')}>{categories.map((value) => <option key={value}>{value}</option>)}</FormField>
        <FormField as={Select} label="Room Type" {...reg('type')}>{['Single', 'Twin Sharing', 'Triple Sharing', 'Quad Sharing'].map((value) => <option key={value}>{value}</option>)}</FormField>
        <FormField as={Select} label="Room Status" {...reg('status')}>{['Active', 'Inactive', 'Maintenance'].map((value) => <option key={value}>{value}</option>)}</FormField>
        <FormField as={Textarea} className="sm:col-span-2" label="Room Description" {...reg('description')} />
      </FormSection>
      <FormSection number="B" title="Capacity">
        <FormField as={Input} error={errors.bedCapacity?.message} label="Total Bed Capacity" min="1" required type="number" {...reg('bedCapacity')} />
        <FormField as={Input} label="Bed Configuration" {...reg('bedConfiguration')} />
        <FormField as={Input} label="Room Size" placeholder="e.g. 240 sq ft" {...reg('roomSize')} />
        <label className="flex items-center gap-2 text-sm"><input className="size-4 accent-primary" type="checkbox" {...reg('attachedBathroom')} /> Attached Bathroom</label>
        <label className="flex items-center gap-2 text-sm"><input className="size-4 accent-primary" type="checkbox" {...reg('balcony')} /> Balcony</label>
      </FormSection>
      <FormSection number="C" title="Pricing">
        {[['monthlyRent', 'Default Monthly Rent'], ['securityDeposit', 'Security Deposit'], ['bookingAmount', 'Booking Amount'], ['electricityCharges', 'Electricity Charges'], ['maintenanceCharges', 'Maintenance Charges']].map(([name, label]) => <FormField as={Input} error={errors[name]?.message} key={name} label={label} min="0" type="number" {...reg(name)} />)}
      </FormSection>
      <FormSection number="D" title="Facilities">
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => <label className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm" key={facility}><input className="size-4 accent-primary" type="checkbox" value={facility} {...reg('amenities')} />{facility}</label>)}
        </div>
      </FormSection>
      <FormSection description="Browser preview only." number="E" title="Room Images">
        <PropertyImagePicker coverImage={form.watch('coverImage')} galleryImages={form.watch('galleryImages') ?? []} onCoverChange={(value) => form.setValue('coverImage', value, { shouldDirty: true })} onGalleryChange={(value) => form.setValue('galleryImages', value, { shouldDirty: true })} />
      </FormSection>
      <FormSection number="F" title="Additional Information">
        <FormField as={Textarea} className="sm:col-span-2" label="Room Notes" {...reg('notes')} />
        <FormField as={Textarea} className="sm:col-span-2" label="Internal Remarks" {...reg('internalRemarks')} />
      </FormSection>
      <Card className="flex justify-end gap-2 p-4"><Button onClick={() => navigate('/rooms-beds/rooms')} type="button" variant="secondary">Cancel</Button><Button type="submit">{room ? 'Save Changes' : 'Create Room'}</Button></Card>
    </form>
  );
}
