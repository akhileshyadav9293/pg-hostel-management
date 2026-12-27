import { zodResolver } from '@hookform/resolvers/zod';
import { Save, Send } from 'lucide-react';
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
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { residentFormSchema } from '../schemas/residentSchema';
import { useResidentStore } from '../store/residentStore';
import { BLOOD_GROUPS, GENDERS, OCCUPATIONS, REFERENCE_SOURCES, RESIDENT_STATUSES, STAY_TYPES } from '../utils/residentConstants';
import { ResidentPhotoPicker } from './ResidentPhotoPicker';

const field = (form, name, label, options = {}) => {
  const error = form.formState.errors[name]?.message;
  const Component = options.as ?? Input;
  return (
    <FormField
      as={Component}
      className={options.className}
      error={error}
      label={label}
      required={options.required}
      type={options.type}
      {...form.register(name)}
      {...options.props}
    >
      {options.options?.map((option) => <option key={option} value={option}>{option}</option>)}
    </FormField>
  );
};

export function ResidentForm({ resident }) {
  const domain = useRoomDomain();
  const navigate = useNavigate();
  const addResident = useResidentStore((state) => state.addResident);
  const updateResident = useResidentStore((state) => state.updateResident);
  const assignBed = useResidentStore((state) => state.assignBed);
  const editing = Boolean(resident);
  const form = useForm({
    resolver: zodResolver(residentFormSchema),
    defaultValues: resident ?? {
      residentId: 'Auto-generated',
      profilePhoto: '',
      fullName: '',
      gender: 'Male',
      dateOfBirth: '',
      maritalStatus: 'Single',
      bloodGroup: '',
      nationality: 'Indian',
      mobile: '',
      alternateMobile: '',
      email: '',
      whatsappNumber: '',
      identityDocumentType: 'Aadhaar Card',
      identityDocumentNumber: '',
      aadhaarNumber: '',
      panNumber: '',
      currentAddressLine1: '',
      currentAddressLine2: '',
      currentCity: '',
      currentState: '',
      currentCountry: 'India',
      currentPincode: '',
      sameAsCurrentAddress: true,
      permanentAddressLine1: '',
      permanentAddressLine2: '',
      permanentCity: '',
      permanentState: '',
      permanentCountry: 'India',
      permanentPincode: '',
      guardianName: '',
      guardianRelationship: '',
      guardianMobile: '',
      guardianAlternateMobile: '',
      guardianEmail: '',
      guardianAddress: '',
      emergencyContactName: '',
      emergencyRelationship: '',
      emergencyMobile: '',
      emergencyAlternateMobile: '',
      occupationType: 'Student',
      companyOrCollege: '',
      designationOrCourse: '',
      workOrCollegeAddress: '',
      workOrCollegeContact: '',
      propertyId: '',
      buildingId: '',
      floorId: '',
      roomId: '',
      bedId: '',
      checkInDate: new Date().toISOString().slice(0, 10),
      expectedCheckOutDate: '',
      monthlyRent: 0,
      securityDeposit: 0,
      bookingAmount: 0,
      rentDueDate: 5,
      stayType: 'Monthly',
      status: 'Active',
      residentNotes: '',
      specialInstructions: '',
      internalRemarks: '',
      referenceSource: 'Walk-in',
    },
  });
  const propertyId = form.watch('propertyId');
  const buildingId = form.watch('buildingId');
  const floorId = form.watch('floorId');
  const roomId = form.watch('roomId');
  const buildings = domain.buildings.filter((item) => item.propertyId === propertyId);
  const floors = domain.floors.filter((item) => item.buildingId === buildingId);
  const rooms = domain.rooms.filter((item) => item.floorId === floorId);
  const beds = domain.beds.filter((item) =>
    item.roomId === roomId &&
    (item.status === 'Available' || item.id === resident?.bedId),
  );
  const selectedRoom = domain.rooms.find((item) => item.id === roomId);
  const resetHierarchy = (level) => {
    if (level <= 1) { form.setValue('buildingId', ''); form.setValue('floorId', ''); form.setValue('roomId', ''); form.setValue('bedId', ''); }
    if (level === 2) { form.setValue('floorId', ''); form.setValue('roomId', ''); form.setValue('bedId', ''); }
    if (level === 3) { form.setValue('roomId', ''); form.setValue('bedId', ''); }
    if (level === 4) form.setValue('bedId', '');
  };

  const persist = (data, saveMode = 'single') => {
    const isEnquiry = saveMode === 'enquiry';
    const profile = {
      ...data,
      residentId:
        resident?.residentId ??
        (data.residentId === 'Auto-generated' ? '' : data.residentId),
      status: isEnquiry ? 'Enquiry' : data.status,
      propertyId: isEnquiry ? data.propertyId : data.propertyId,
      monthlyRent: Number(data.monthlyRent),
    };
    if (profile.sameAsCurrentAddress) {
      profile.permanentAddressLine1 = data.currentAddressLine1;
      profile.permanentAddressLine2 = data.currentAddressLine2;
      profile.permanentCity = data.currentCity;
      profile.permanentState = data.currentState;
      profile.permanentCountry = data.currentCountry;
      profile.permanentPincode = data.currentPincode;
    }
    const result = editing ? updateResident(resident.id, profile) : addResident(profile);
    if (!result.ok) return toast.error(result.error);
    let saved = result.data;
    const currentAllocation = useResidentStore.getState().getActiveAllocation(saved.id);
    if (!isEnquiry && profile.bedId && ['Active', 'Reserved'].includes(profile.status) && !currentAllocation) {
      const allocation = profile.status === 'Reserved'
        ? useResidentStore.getState().reserveBed(saved.id, profile.bedId, profile)
        : assignBed(saved.id, profile.bedId, {
            allocationDate: profile.checkInDate,
            expectedVacatingDate: profile.expectedCheckOutDate,
            monthlyRent: profile.monthlyRent,
            securityDeposit: profile.securityDeposit,
          });
      if (!allocation.ok) {
        toast.error('Resident was saved, but allocation failed', { description: allocation.error });
        navigate(`/residents/${saved.id}`);
        return;
      }
      saved = useResidentStore.getState().getResidentById(saved.id);
    }
    toast.success(isEnquiry ? 'Enquiry saved' : editing ? 'Resident updated' : 'Resident created');
    if (saveMode === 'another') {
      form.reset();
      return;
    }
    navigate(`/residents/${saved.id}`);
  };

  return (
    <form className="space-y-6" noValidate onSubmit={form.handleSubmit((values) => persist(values))}>
      <FormSection description="Identity and profile details." number="A" title="Basic Information">
        <div className="sm:col-span-2"><ResidentPhotoPicker onChange={(value) => form.setValue('profilePhoto', value, { shouldDirty: true })} photo={form.watch('profilePhoto')} resident={resident} /></div>
        {field(form, 'fullName', 'Full Name', { required: true })}
        {field(form, 'residentId', 'Resident ID', { props: { readOnly: true } })}
        {field(form, 'gender', 'Gender', { as: Select, required: true, options: GENDERS })}
        {field(form, 'dateOfBirth', 'Date of Birth', { type: 'date' })}
        {field(form, 'maritalStatus', 'Marital Status', { as: Select, options: ['Single', 'Married', 'Other', 'Prefer Not to Say'] })}
        {field(form, 'bloodGroup', 'Blood Group', { as: Select, options: ['', ...BLOOD_GROUPS] })}
        {field(form, 'nationality', 'Nationality')}
      </FormSection>
      <FormSection number="B" title="Contact Information">
        {field(form, 'mobile', 'Primary Mobile Number', { required: true, props: { inputMode: 'tel' } })}
        {field(form, 'alternateMobile', 'Alternate Mobile Number')}
        {field(form, 'email', 'Email Address', { type: 'email' })}
        {field(form, 'whatsappNumber', 'WhatsApp Number')}
      </FormSection>
      <FormSection number="C" title="Identity Information">
        {field(form, 'identityDocumentType', 'Identity Document Type', { as: Select, options: ['Aadhaar Card', 'PAN Card', 'Passport', 'Driving Licence', 'Voter ID', 'Other'] })}
        {field(form, 'identityDocumentNumber', 'Identity Document Number')}
        {field(form, 'aadhaarNumber', 'Aadhaar Number')}
        {field(form, 'panNumber', 'PAN Number', { props: { className: 'uppercase' } })}
      </FormSection>
      <FormSection number="D" title="Current Address">
        {field(form, 'currentAddressLine1', 'Address Line 1', { className: 'sm:col-span-2' })}
        {field(form, 'currentAddressLine2', 'Address Line 2', { className: 'sm:col-span-2' })}
        {field(form, 'currentCity', 'City')}{field(form, 'currentState', 'State')}
        {field(form, 'currentCountry', 'Country')}{field(form, 'currentPincode', 'Pincode')}
      </FormSection>
      <FormSection number="D2" title="Permanent Address">
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input className="size-4 accent-primary" type="checkbox" {...form.register('sameAsCurrentAddress')} /> Same as Current Address</label>
        {field(form, 'permanentAddressLine1', 'Address Line 1', { className: 'sm:col-span-2' })}
        {field(form, 'permanentAddressLine2', 'Address Line 2', { className: 'sm:col-span-2' })}
        {field(form, 'permanentCity', 'City')}{field(form, 'permanentState', 'State')}
        {field(form, 'permanentCountry', 'Country')}{field(form, 'permanentPincode', 'Pincode')}
      </FormSection>
      <FormSection number="E" title="Guardian Information">
        {field(form, 'guardianName', 'Guardian Name')}{field(form, 'guardianRelationship', 'Relationship')}
        {field(form, 'guardianMobile', 'Mobile Number')}{field(form, 'guardianAlternateMobile', 'Alternate Mobile')}
        {field(form, 'guardianEmail', 'Email', { type: 'email' })}
        {field(form, 'guardianAddress', 'Address', { as: Textarea })}
      </FormSection>
      <FormSection number="F" title="Emergency Contact">
        {field(form, 'emergencyContactName', 'Contact Person Name')}{field(form, 'emergencyRelationship', 'Relationship')}
        {field(form, 'emergencyMobile', 'Mobile Number')}{field(form, 'emergencyAlternateMobile', 'Alternate Number')}
      </FormSection>
      <FormSection number="G" title="Employment / Education">
        {field(form, 'occupationType', 'Occupation Type', { as: Select, options: OCCUPATIONS })}
        {field(form, 'companyOrCollege', 'Company / College Name')}
        {field(form, 'designationOrCourse', 'Designation / Course')}
        {field(form, 'workOrCollegeContact', 'Work / College Contact')}
        {field(form, 'workOrCollegeAddress', 'Office / College Address', { as: Textarea, className: 'sm:col-span-2' })}
      </FormSection>
      <FormSection description="Selections are restricted to valid, available inventory." number="H" title="Stay & Allocation">
        <FormField as={Select} error={form.formState.errors.propertyId?.message} label="Property" {...form.register('propertyId', { onChange: () => resetHierarchy(1) })}><option value="">Select property</option>{domain.properties.filter((item) => item.status === 'Active').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Building" {...form.register('buildingId', { onChange: () => resetHierarchy(2) })}><option value="">Select building</option>{buildings.filter((item) => item.status === 'Active').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Floor" {...form.register('floorId', { onChange: () => resetHierarchy(3) })}><option value="">Select floor</option>{floors.filter((item) => item.status === 'Active').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</FormField>
        <FormField as={Select} label="Room" {...form.register('roomId', { onChange: () => { resetHierarchy(4); const room = domain.rooms.find((item) => item.id === form.getValues('roomId')); if (room) form.setValue('monthlyRent', room.monthlyRent); } })}><option value="">Select room</option>{rooms.filter((item) => item.status === 'Active').map((item) => <option key={item.id} value={item.id}>Room {item.number}</option>)}</FormField>
        <FormField as={Select} error={form.formState.errors.bedId?.message} label="Bed" {...form.register('bedId')}><option value="">Select available bed</option>{beds.map((item) => <option key={item.id} value={item.id}>Bed {item.number}</option>)}</FormField>
        {field(form, 'checkInDate', 'Check-in Date', { type: 'date' })}
        {field(form, 'expectedCheckOutDate', 'Expected Check-out Date', { type: 'date' })}
        {field(form, 'monthlyRent', 'Monthly Rent', { type: 'number' })}
        {field(form, 'securityDeposit', 'Security Deposit', { type: 'number' })}
        {field(form, 'bookingAmount', 'Booking Amount', { type: 'number' })}
        {field(form, 'rentDueDate', 'Rent Due Date', { type: 'number', props: { min: 1, max: 28 } })}
        {field(form, 'stayType', 'Stay Type', { as: Select, options: STAY_TYPES })}
        {field(form, 'status', 'Resident Status', { as: Select, options: RESIDENT_STATUSES })}
        {selectedRoom ? <p className="text-xs text-muted-foreground sm:col-span-2">Selected room capacity: {selectedRoom.totalBeds} beds · {selectedRoom.availableBeds} currently available.</p> : null}
      </FormSection>
      <FormSection number="I" title="Additional Information">
        {field(form, 'residentNotes', 'Resident Notes', { as: Textarea, className: 'sm:col-span-2' })}
        {field(form, 'specialInstructions', 'Special Instructions', { as: Textarea, className: 'sm:col-span-2' })}
        {field(form, 'internalRemarks', 'Internal Remarks', { as: Textarea, className: 'sm:col-span-2' })}
        {field(form, 'referenceSource', 'Reference Source', { as: Select, options: REFERENCE_SOURCES })}
      </FormSection>
      <Card className="sticky bottom-4 flex flex-wrap justify-end gap-2 p-4 shadow-lg">
        <Button onClick={() => navigate('/residents')} type="button" variant="ghost">Cancel</Button>
        <Button onClick={() => form.reset()} type="button" variant="ghost">Reset</Button>
        {!editing ? <Button onClick={() => { form.setValue('status', 'Enquiry'); form.setValue('bedId', ''); form.handleSubmit((values) => persist(values, 'enquiry'))(); }} type="button" variant="secondary">Save as Enquiry</Button> : null}
        {!editing ? <Button onClick={() => form.handleSubmit((values) => persist(values, 'another'))()} type="button" variant="secondary"><Save /> Save & Add Another</Button> : null}
        <Button type="submit"><Send /> {editing ? 'Save Changes' : 'Save Resident'}</Button>
      </Card>
    </form>
  );
}
