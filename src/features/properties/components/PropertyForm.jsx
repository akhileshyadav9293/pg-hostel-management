import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Save, Send } from 'lucide-react';
import { useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/utils/cn';

import { AMENITIES, PROPERTY_CATEGORIES, PROPERTY_TYPES } from '../data/propertyConstants';
import { useUnsavedChanges } from '../hooks/useUnsavedChanges';
import { defaultPropertyValues, propertyFormSchema } from '../schemas/propertySchema';
import { usePropertyStore } from '../store/propertyStore';
import { FormSection } from './FormSection';
import { PropertyImagePicker } from './PropertyImagePicker';

function FormControl({ as: Component = Input, label, name, form, className, options, ...props }) {
  const {
    register,
    formState: { errors },
  } = form;
  const error = errors[name]?.message;
  const { ref: inputRef, ...registration } = register(name);
  return (
    <FormField
      as={Component}
      className={className}
      error={error}
      inputRef={inputRef}
      label={label}
      required={props.required}
      {...registration}
      {...props}
    >
      {options?.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </FormField>
  );
}

export function PropertyForm({ initialProperty, generatedCode }) {
  const navigate = useNavigate();
  const addProperty = usePropertyStore((state) => state.addProperty);
  const updateProperty = usePropertyStore((state) => state.updateProperty);
  const isEditing = Boolean(initialProperty);
  const defaults = initialProperty
    ? {
        ...initialProperty,
        status: initialProperty.status === 'Draft' ? 'Inactive' : initialProperty.status,
      }
    : defaultPropertyValues(generatedCode);

  const form = useForm({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: defaults,
    mode: 'onBlur',
  });
  const {
    handleSubmit,
    watch,
    setValue,
    reset,
    trigger,
    setError,
    getValues,
    formState: { isDirty, isSubmitting },
  } = form;
  const savingRef = useRef(false);
  const blocker = useUnsavedChanges(
    () => isDirty && !isSubmitting && !savingRef.current,
  );
  const selectedAmenities = watch('amenities') ?? [];

  const persist = (data, draft = false) => {
    savingRef.current = true;
    const saved = isEditing
      ? updateProperty(initialProperty.id, data)
      : addProperty(data, draft);
    if (!saved) {
      savingRef.current = false;
      toast.error('The property could not be saved.');
      return;
    }
    reset(data);
    toast.success(draft ? 'Property draft saved' : isEditing ? 'Property updated' : 'Property created');
    navigate(`/properties/${saved.id}`);
  };

  const saveDraft = async () => {
    const validName = await trigger('name');
    if (!validName) {
      setError('name', { message: 'Enter a property name before saving a draft' });
      return;
    }
    const values = { ...defaultPropertyValues(generatedCode), ...getValues() };
    persist(values, true);
  };

  const cancel = () => navigate('/properties');

  return (
    <>
      <form className="space-y-6" noValidate onSubmit={handleSubmit((data) => persist(data))}>
        <FormSection description="Property identity, classification and lifecycle status." number="A" title="Basic Information">
          <FormControl form={form} label="Property Name" name="name" required placeholder="e.g. Sunrise Residency" />
          <FormControl aria-readonly className="opacity-80" form={form} label="Property Code" name="code" readOnly />
          <FormControl as={Select} form={form} label="Property Type" name="type" options={PROPERTY_TYPES} required />
          <FormControl as={Select} form={form} label="Property Category" name="category" options={PROPERTY_CATEGORIES} required />
          <FormControl as={Textarea} className="sm:col-span-2" form={form} label="Description" name="description" placeholder="Describe the property and its ideal residents" />
          <FormControl as={Select} form={form} label="Status" name="status" options={['Active', 'Inactive']} required />
        </FormSection>

        <FormSection description="Who owns and manages the property?" number="B" title="Contact Information">
          <FormControl form={form} label="Owner Name" name="ownerName" required />
          <FormControl form={form} inputMode="tel" label="Primary Contact Number" name="primaryContact" required />
          <FormControl form={form} inputMode="tel" label="Alternate Contact Number" name="alternateContact" />
          <FormControl form={form} label="Email Address" name="email" required type="email" />
          <FormControl form={form} label="Property Manager" name="manager" required />
          <FormControl form={form} inputMode="tel" label="Emergency Contact" name="emergencyContact" required />
        </FormSection>

        <FormSection description="Complete postal location for the property." number="C" title="Address Information">
          <FormControl className="sm:col-span-2" form={form} label="Address Line 1" name="addressLine1" required />
          <FormControl className="sm:col-span-2" form={form} label="Address Line 2" name="addressLine2" />
          <FormControl form={form} label="City" name="city" required />
          <FormControl form={form} label="State" name="state" required />
          <FormControl form={form} inputMode="numeric" label="PIN Code" name="pinCode" required />
          <FormControl form={form} label="Country" name="country" required />
        </FormSection>

        <FormSection description="Set the current capacity and physical inventory." number="D" title="Property Configuration">
          <FormControl form={form} label="Number of Buildings" min="1" name="buildingsCount" required type="number" />
          <FormControl form={form} label="Number of Floors" min="1" name="floors" required type="number" />
          <FormControl form={form} label="Total Rooms" min="1" name="totalRooms" required type="number" />
          <FormControl form={form} label="Total Beds" min="1" name="totalBeds" required type="number" />
          <FormControl form={form} label="Maximum Resident Capacity" min="1" name="maxCapacity" required type="number" />
        </FormSection>

        <FormSection description="Set standard amounts in Indian rupees." number="E" title="Pricing Configuration">
          <FormControl form={form} label="Default Monthly Rent" min="1" name="defaultRent" required type="number" />
          <FormControl form={form} label="Security Deposit" min="0" name="securityDeposit" type="number" />
          <FormControl form={form} label="Booking Amount" min="0" name="bookingAmount" type="number" />
          <FormControl form={form} label="Late Payment Fee" min="0" name="latePaymentFee" type="number" />
          <FormControl form={form} label="Rent Due Date" max="28" min="1" name="rentDueDate" required type="number" />
          <FormControl form={form} label="Electricity Charges" min="0" name="electricityCharges" type="number" />
          <FormControl form={form} label="Maintenance Charges" min="0" name="maintenanceCharges" type="number" />
        </FormSection>

        <FormSection description="Select amenities currently available to residents." number="F" title="Facilities and Amenities">
          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
            {AMENITIES.map((amenity) => (
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 text-sm hover:bg-muted/40" key={amenity}>
                <input
                  checked={selectedAmenities.includes(amenity)}
                  className="size-4 rounded border-input accent-primary"
                  onChange={(event) => {
                    setValue(
                      'amenities',
                      event.target.checked
                        ? [...selectedAmenities, amenity]
                        : selectedAmenities.filter((item) => item !== amenity),
                      { shouldDirty: true },
                    );
                  }}
                  type="checkbox"
                />
                {amenity}
              </label>
            ))}
          </div>
        </FormSection>

        <FormSection description="Images stay in this browser demo and are not uploaded." number="G" title="Property Images">
          <PropertyImagePicker
            coverImage={watch('coverImage')}
            galleryImages={watch('galleryImages') ?? []}
            onCoverChange={(value) => setValue('coverImage', value, { shouldDirty: true })}
            onGalleryChange={(value) => setValue('galleryImages', value, { shouldDirty: true })}
          />
        </FormSection>

        <FormSection description="Opening details and private operator notes." number="H" title="Additional Information">
          <FormControl form={form} label="Property Opening Date" name="openingDate" required type="date" />
          <FormControl as={Textarea} className="sm:col-span-2" form={form} label="Property Notes" name="notes" />
          <FormControl as={Textarea} className="sm:col-span-2" form={form} label="Internal Remarks" name="internalRemarks" />
        </FormSection>

        <div className="sticky bottom-4 z-20 flex flex-col-reverse gap-3 rounded-xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            <Building2 className="mr-1.5 inline size-3.5" />
            Property changes are saved to this browser only.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={cancel} type="button" variant="ghost">Cancel</Button>
            {!isEditing ? (
              <Button onClick={saveDraft} type="button" variant="secondary">
                <Save /> Save as Draft
              </Button>
            ) : null}
            <Button className={cn(isSubmitting && 'pointer-events-none opacity-70')} disabled={isSubmitting} type="submit">
              <Send /> {isEditing ? 'Save Changes' : 'Create Property'}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        description="Your property changes have not been saved. Leave and discard them?"
        onConfirm={() => blocker.proceed?.()}
        onOpenChange={(open) => !open && blocker.reset?.()}
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        confirmLabel="Discard changes"
        destructive
      />
    </>
  );
}
