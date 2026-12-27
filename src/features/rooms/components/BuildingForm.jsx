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
import { buildingFormSchema } from '../schemas/roomSchema';
import { useRoomManagementStore } from '../store/roomManagementStore';
import { nextCode } from '../utils/roomDashboard';

export function BuildingForm({ building }) {
  const navigate = useNavigate();
  const domain = useRoomDomain();
  const addBuilding = useRoomManagementStore((state) => state.addBuilding);
  const updateBuilding = useRoomManagementStore((state) => state.updateBuilding);
  const form = useForm({
    resolver: zodResolver(buildingFormSchema),
    defaultValues: building ?? {
      name: '',
      code: nextCode('BLD', domain.buildings),
      propertyId: '',
      type: 'PG Block',
      description: '',
      address: '',
      managerName: '',
      contactNumber: '',
      floors: 1,
      status: 'Active',
      coverImage: '',
      galleryImages: [],
      notes: '',
    },
  });
  const submit = form.handleSubmit((values) => {
    const result = building ? updateBuilding(building.id, values) : addBuilding(values);
    if (!result.ok) return toast.error(result.error);
    toast.success(building ? 'Building updated' : 'Building created');
    navigate(`/rooms-beds/buildings/${result.data.id}`);
  });
  const errors = form.formState.errors;
  const reg = (name) => form.register(name);

  return (
    <form className="space-y-6" noValidate onSubmit={submit}>
      <FormSection number="A" title="Building Information">
        <FormField as={Input} error={errors.name?.message} label="Building Name" required {...reg('name')} />
        <FormField as={Input} error={errors.code?.message} label="Building Code" readOnly required {...reg('code')} />
        <FormField as={Select} error={errors.propertyId?.message} label="Property" required {...reg('propertyId')}>
          <option value="">Select property</option>
          {domain.properties.filter((property) => property.status === 'Active').map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
        </FormField>
        <FormField as={Select} label="Building Type" {...reg('type')}>{['Residential', 'Hostel Block', 'PG Block', 'Dormitory', 'Other'].map((type) => <option key={type}>{type}</option>)}</FormField>
        <FormField as={Textarea} className="sm:col-span-2" label="Building Description" {...reg('description')} />
        <FormField as={Input} className="sm:col-span-2" label="Building Address" {...reg('address')} />
      </FormSection>
      <FormSection number="B" title="Management & Configuration">
        <FormField as={Input} error={errors.managerName?.message} label="Building Manager Name" required {...reg('managerName')} />
        <FormField as={Input} error={errors.contactNumber?.message} inputMode="tel" label="Contact Number" required {...reg('contactNumber')} />
        <FormField as={Input} min="1" label="Number of Floors" required type="number" {...reg('floors')} />
        <FormField as={Select} label="Building Status" {...reg('status')}>{['Active', 'Inactive', 'Maintenance'].map((status) => <option key={status}>{status}</option>)}</FormField>
      </FormSection>
      <FormSection description="Browser preview only; files are not uploaded." number="C" title="Building Images">
        <PropertyImagePicker
          coverImage={form.watch('coverImage')}
          galleryImages={form.watch('galleryImages') ?? []}
          onCoverChange={(value) => form.setValue('coverImage', value, { shouldDirty: true })}
          onGalleryChange={(value) => form.setValue('galleryImages', value, { shouldDirty: true })}
        />
      </FormSection>
      <Card className="flex justify-end gap-2 p-4">
        <Button onClick={() => navigate('/rooms-beds/buildings')} type="button" variant="secondary">Cancel</Button>
        <Button type="submit">{building ? 'Save Changes' : 'Create Building'}</Button>
      </Card>
    </form>
  );
}
