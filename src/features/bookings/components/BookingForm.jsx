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
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { bookingFormSchema } from '../schemas/bookingSchemas';
import { useBookingStore } from '../store/bookingStore';
import { bookingTotal, paymentStatus } from '../utils/bookingHelpers';
import { PropertyBedSelector } from './PropertyBedSelector';

const field = (form, name, label, options = {}) => (
  <FormField as={options.as ?? Input} className={options.className} error={form.formState.errors[name]?.message} label={label} required={options.required} type={options.type} {...form.register(name)}>
    {options.options?.map((option) => <option key={option} value={option}>{option}</option>)}
  </FormField>
);

export function BookingForm({ booking }) {
  const navigate = useNavigate();
  const roomDomain = useRoomDomain();
  const residents = useResidentStore((state) => state.residents);
  const addBooking = useBookingStore((state) => state.addBooking);
  const updateBooking = useBookingStore((state) => state.updateBooking);
  const createReservation = useBookingStore((state) => state.createReservation);
  const addPayment = useBookingStore((state) => state.addPayment);
  const form = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: booking ?? {
      residentId: '',
      residentName: '',
      residentPhone: '',
      applicantEmail: '',
      alternatePhone: '',
      gender: 'Prefer Not to Say',
      dateOfBirth: '',
      occupation: '',
      companyOrCollege: '',
      currentCity: '',
      source: 'Walk-in',
      propertyId: '',
      buildingId: '',
      floorId: '',
      roomId: '',
      bedId: '',
      bookingDate: new Date().toISOString().slice(0, 10),
      expectedCheckInDate: '',
      expectedCheckOutDate: '',
      stayType: 'Monthly',
      monthlyRent: 0,
      securityDeposit: 0,
      bookingAmount: 2000,
      additionalCharges: 0,
      discount: 0,
      finalAmount: 2000,
      amountPaid: 0,
      paymentStatus: 'Unpaid',
      paymentMethod: 'UPI',
      paymentDate: new Date().toISOString().slice(0, 10),
      transactionReference: '',
      paymentNotes: '',
      rentDueDate: 5,
      status: 'Pending',
      guardianName: '',
      guardianRelationship: '',
      guardianMobile: '',
      guardianAlternateMobile: '',
      guardianEmail: '',
      guardianAddress: '',
      emergencyContactName: '',
      emergencyContactNumber: '',
      notes: '',
      specialInstructions: '',
      internalRemarks: '',
      referenceName: '',
      sourceDetails: '',
      reservationId: '',
    },
  });
  const bookingAmount = form.watch('bookingAmount');
  const additionalCharges = form.watch('additionalCharges');
  const discount = form.watch('discount');
  const amountPaid = form.watch('amountPaid');
  const finalAmount = bookingTotal({ bookingAmount, additionalCharges, discount });
  const submit = form.handleSubmit((values) => {
    let residentId = values.residentId;
    const payload = { ...values, residentId, finalAmount, paymentStatus: paymentStatus(finalAmount, amountPaid) };
    const result = booking ? updateBooking(booking.id, payload) : addBooking(payload);
    if (!result.ok) return toast.error(result.error);
    const saved = result.data;
    if (!booking && ['Reserved', 'Confirmed'].includes(saved.status) && saved.bedId) {
      const reservation = createReservation({ ...saved, bookingId: saved.id, reservationAmount: saved.bookingAmount });
      if (!reservation.ok) {
        toast.error('Booking saved, but reservation failed', { description: reservation.error });
        navigate(`/bookings/${saved.id}`);
        return;
      }
    }
    if (!booking && Number(amountPaid) > 0) {
      const payment = addPayment({
        bookingId: saved.id,
        residentId: residentId || saved.residentId || '',
        amount: Number(amountPaid),
        type: 'Booking Amount',
        method: values.paymentMethod,
        status: 'Paid',
        paidAt: `${values.paymentDate}T10:00:00.000Z`,
        reference: values.transactionReference,
        notes: values.paymentNotes,
      });
      if (!payment.ok) toast.error('Booking saved, but payment could not be recorded', { description: payment.error });
    }
    toast.success(booking ? 'Booking updated' : 'Booking created');
    navigate(`/bookings/${saved.id}`);
  });

  return (
    <form className="space-y-6" noValidate onSubmit={submit}>
      <FormSection description="Choose an existing resident or enter a new prospective applicant." number="A" title="Applicant Information">
        <FormField as={Select} className="sm:col-span-2" label="Existing Resident" onChange={(event) => {
          const resident = residents.find((item) => item.id === event.target.value);
          form.setValue('residentId', resident?.id ?? '');
          if (resident) {
            form.setValue('residentName', resident.fullName);
            form.setValue('residentPhone', resident.mobile);
            form.setValue('applicantEmail', resident.email);
            form.setValue('gender', resident.gender);
            form.setValue('currentCity', resident.currentCity);
            form.setValue('companyOrCollege', resident.companyOrCollege);
          }
        }} value={form.watch('residentId')}><option value="">New prospective applicant</option>{residents.map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.residentId}</option>)}</FormField>
        {field(form, 'residentName', 'Full Name', { required: true })}
        {field(form, 'residentPhone', 'Mobile Number', { required: true })}
        {field(form, 'alternatePhone', 'Alternate Mobile Number')}
        {field(form, 'applicantEmail', 'Email Address', { type: 'email' })}
        {field(form, 'gender', 'Gender', { as: Select, options: ['Male', 'Female', 'Other', 'Prefer Not to Say'] })}
        {field(form, 'dateOfBirth', 'Date of Birth', { type: 'date' })}
        {field(form, 'occupation', 'Occupation')}
        {field(form, 'companyOrCollege', 'Company / College Name')}
        {field(form, 'currentCity', 'Current City')}
        {field(form, 'source', 'Booking Source', { as: Select, options: ['Walk-in', 'Website', 'Phone Call', 'WhatsApp', 'Referral', 'Social Media', 'Other'] })}
      </FormSection>
      <FormSection description="Only active hierarchy records and available beds are selectable." number="B" title="Property Selection"><PropertyBedSelector form={form} roomDomain={roomDomain} /></FormSection>
      <FormSection number="C" title="Booking Details">
        {field(form, 'bookingDate', 'Booking Date', { type: 'date', required: true })}
        {field(form, 'expectedCheckInDate', 'Expected Check-in Date', { type: 'date', required: true })}
        {field(form, 'expectedCheckOutDate', 'Expected Check-out Date', { type: 'date' })}
        {field(form, 'stayType', 'Stay Type', { as: Select, options: ['Monthly', 'Short Term', 'Long Term'] })}
        {field(form, 'monthlyRent', 'Monthly Rent', { type: 'number' })}
        {field(form, 'securityDeposit', 'Security Deposit', { type: 'number' })}
        {field(form, 'bookingAmount', 'Booking Amount', { type: 'number' })}
        {field(form, 'additionalCharges', 'Additional Charges', { type: 'number' })}
        {field(form, 'discount', 'Discount', { type: 'number' })}
        {field(form, 'rentDueDate', 'Rent Due Date', { type: 'number' })}
        {field(form, 'status', 'Booking Status', { as: Select, options: ['Enquiry', 'Pending', 'Reserved', 'Confirmed', 'Waitlisted'] })}
        <div className="rounded-xl bg-muted/40 p-4 sm:col-span-2"><p className="text-xs text-muted-foreground">Final booking amount</p><p className="mt-1 text-2xl font-semibold">{formatCurrency(finalAmount)}</p></div>
      </FormSection>
      <FormSection description="Demo advance record only. No payment gateway is used." number="D" title="Payment / Advance Details">
        {field(form, 'amountPaid', 'Amount Received', { type: 'number' })}
        <FormField as={Select} label="Payment Method" {...form.register('paymentMethod')}>{['Cash', 'UPI', 'Bank Transfer', 'Card', 'Other'].map((item) => <option key={item}>{item}</option>)}</FormField>
        {field(form, 'paymentDate', 'Payment Date', { type: 'date' })}
        {field(form, 'transactionReference', 'Transaction Reference')}
        {field(form, 'paymentNotes', 'Payment Notes', { as: Textarea, className: 'sm:col-span-2' })}
        <div className="rounded-xl bg-muted/40 p-4 sm:col-span-2"><p className="text-sm">Booking amount: <strong>{formatCurrency(finalAmount)}</strong> · Received: <strong>{formatCurrency(Number(amountPaid) || 0)}</strong> · Remaining: <strong>{formatCurrency(Math.max(0, finalAmount - Number(amountPaid || 0)))}</strong></p></div>
      </FormSection>
      <FormSection number="E" title="Guardian / Contact Information">
        {field(form, 'guardianName', 'Guardian Name')}{field(form, 'guardianRelationship', 'Relationship')}
        {field(form, 'guardianMobile', 'Guardian Mobile')}{field(form, 'guardianAlternateMobile', 'Alternate Mobile')}
        {field(form, 'guardianEmail', 'Email', { type: 'email' })}{field(form, 'guardianAddress', 'Address', { as: Textarea })}
        {field(form, 'emergencyContactName', 'Emergency Contact Name')}{field(form, 'emergencyContactNumber', 'Emergency Contact Number')}
      </FormSection>
      <FormSection number="F" title="Additional Details">
        {field(form, 'notes', 'Booking Notes', { as: Textarea, className: 'sm:col-span-2' })}
        {field(form, 'specialInstructions', 'Special Instructions', { as: Textarea, className: 'sm:col-span-2' })}
        {field(form, 'internalRemarks', 'Internal Remarks', { as: Textarea, className: 'sm:col-span-2' })}
        {field(form, 'referenceName', 'Reference Name')}{field(form, 'sourceDetails', 'Source Details')}
      </FormSection>
      <Card className="flex flex-wrap justify-end gap-2 p-4"><Button onClick={() => navigate('/bookings/list')} type="button" variant="secondary">Cancel</Button><Button onClick={() => form.reset()} type="button" variant="ghost">Reset</Button><Button type="submit">{booking ? 'Save Changes' : 'Create Booking'}</Button></Card>
    </form>
  );
}
