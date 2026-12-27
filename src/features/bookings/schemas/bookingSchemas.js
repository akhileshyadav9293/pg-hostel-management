import { z } from 'zod';

export const BOOKING_STATUSES = ['Enquiry', 'Pending', 'Reserved', 'Confirmed', 'Checked In', 'Cancelled', 'Expired', 'Waitlisted'];
export const RESERVATION_STATUSES = ['Active', 'Confirmed', 'Converted', 'Cancelled', 'Expired'];
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'];
export const WAITLIST_STATUSES = ['Waiting', 'Contacted', 'Bed Available', 'Converted', 'Cancelled'];

const id = z.string().trim().min(1, 'ID is required');
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid YYYY-MM-DD date');
const optionalDate = z.string().trim().refine(
  (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
  'Use a valid YYYY-MM-DD date',
).default('');
const timestamp = z.string().trim().min(1, 'Timestamp is required');
const money = z.coerce.number().nonnegative('Amount cannot be negative').default(0);
const optionalId = z.string().trim().default('');
const hierarchyFields = {
  propertyId: id,
  buildingId: optionalId,
  floorId: optionalId,
  roomId: optionalId,
  bedId: optionalId,
};
const identityFields = {
  ...hierarchyFields,
  residentId: id,
  residentName: z.string().trim().min(1, 'Applicant name is required').max(120),
  residentPhone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
};

export const bookingInputSchema = z.object({
  ...identityFields,
  residentId: optionalId,
  bookingDate: date,
  expectedCheckInDate: date,
  checkInDate: optionalDate,
  expectedCheckOutDate: optionalDate,
  expiryDate: optionalDate,
  stayType: z.enum(['Monthly', 'Short Term', 'Long Term']).default('Monthly'),
  monthlyRent: money,
  securityDeposit: money,
  bookingAmount: money,
  additionalCharges: money,
  discount: money,
  finalAmount: money,
  amountPaid: money,
  applicantEmail: z.string().trim().email('Enter a valid email address').or(z.literal('')).default(''),
  alternatePhone: z.string().trim().default(''),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer Not to Say']).default('Prefer Not to Say'),
  dateOfBirth: optionalDate,
  occupation: z.string().trim().max(120).default(''),
  companyOrCollege: z.string().trim().max(160).default(''),
  currentCity: z.string().trim().max(80).default(''),
  guardianName: z.string().trim().max(120).default(''),
  guardianRelationship: z.string().trim().max(80).default(''),
  guardianMobile: z.string().trim().default(''),
  guardianAlternateMobile: z.string().trim().default(''),
  guardianEmail: z.string().trim().email('Enter a valid guardian email').or(z.literal('')).default(''),
  guardianAddress: z.string().trim().max(300).default(''),
  emergencyContactName: z.string().trim().max(120).default(''),
  emergencyContactNumber: z.string().trim().default(''),
  paymentStatus: z.enum(['Unpaid', 'Partial', 'Partially Paid', 'Paid', 'Refunded']).default('Unpaid'),
  status: z.enum(BOOKING_STATUSES).default('Pending'),
  reservationId: optionalId,
  source: z.enum(['Walk-in', 'Website', 'Phone Call', 'Phone', 'WhatsApp', 'Referral', 'Broker', 'Social Media', 'Other']).default('Walk-in'),
  notes: z.string().trim().max(1000).default(''),
  specialInstructions: z.string().trim().max(1000).default(''),
  internalRemarks: z.string().trim().max(1000).default(''),
  referenceName: z.string().trim().max(120).default(''),
  sourceDetails: z.string().trim().max(300).default(''),
  rentDueDate: z.coerce.number().int().min(1).max(28).default(5),
  paymentMethod: z.enum(['Cash', 'UPI', 'Bank Transfer', 'Card', 'Other']).default('UPI'),
  paymentDate: optionalDate,
  transactionReference: z.string().trim().max(120).default(''),
  paymentNotes: z.string().trim().max(500).default(''),
}).superRefine((booking, context) => {
  if (booking.expectedCheckOutDate && booking.expectedCheckOutDate < booking.expectedCheckInDate) {
    context.addIssue({ code: 'custom', path: ['expectedCheckOutDate'], message: 'Expected check-out cannot be before check-in' });
  }
  if (booking.status === 'Checked In' && !booking.checkInDate) {
    context.addIssue({ code: 'custom', path: ['checkInDate'], message: 'Checked-in bookings require a check-in date' });
  }
});

export const bookingSchema = bookingInputSchema.extend({
  id: z.string().trim().regex(/^BKG-\d{4}-\d{4,}$/, 'Booking ID must use BKG-YYYY-NNNN'),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const reservationInputSchema = z.object({
  bookingId: optionalId,
  ...identityFields,
  residentId: optionalId,
  startDate: date,
  expiresAt: timestamp,
  expectedCheckInDate: date,
  reservationAmount: money,
  status: z.enum(RESERVATION_STATUSES).default('Active'),
  notes: z.string().trim().max(1000).default(''),
  cancelledAt: z.string().trim().default(''),
  expiredAt: z.string().trim().default(''),
  convertedAt: z.string().trim().default(''),
});

export const reservationSchema = reservationInputSchema.extend({
  id: z.string().trim().regex(/^RSV-\d{4}-\d{4,}$/, 'Reservation ID must use RSV-YYYY-NNNN'),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const bookingPaymentInputSchema = z.object({
  bookingId: optionalId,
  reservationId: optionalId,
  residentId: optionalId,
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  type: z.enum(['Booking Amount', 'Reservation Fee', 'Security Deposit', 'Refund']),
  method: z.enum(['Cash', 'UPI', 'Card', 'Bank Transfer', 'Cheque', 'Other']),
  status: z.enum(PAYMENT_STATUSES).default('Paid'),
  paidAt: timestamp.optional(),
  reference: z.string().trim().max(120).default(''),
  notes: z.string().trim().max(500).default(''),
});

export const bookingPaymentSchema = bookingPaymentInputSchema.extend({
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const bookingActivityInputSchema = z.object({
  bookingId: optionalId,
  reservationId: optionalId,
  residentId: id.optional(),
  type: z.enum(['created', 'updated', 'confirmed', 'reserved', 'payment', 'refunded', 'cancelled', 'expired', 'converted', 'checked-in', 'waitlisted', 'promoted']),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  details: z.record(z.string(), z.unknown()).default({}),
});

export const bookingActivitySchema = bookingActivityInputSchema.extend({
  id,
  at: timestamp,
  by: z.string().trim().min(1).max(120).default('Property Manager'),
});

export const waitlistInputSchema = z.object({
  ...identityFields,
  residentId: optionalId,
  applicantEmail: z.string().trim().email('Enter a valid email address').or(z.literal('')).default(''),
  preferredGender: z.enum(['Male', 'Female', 'Mixed', 'Any']).default('Any'),
  preferredRoomType: z.enum(['Single', 'Twin Sharing', 'Triple Sharing', 'Quad Sharing', 'Dormitory', 'Any']).default('Any'),
  preferredCheckInDate: date,
  preferredCheckOutDate: optionalDate,
  budgetMin: money,
  budgetMax: money,
  priority: z.coerce.number().int().min(1).default(1),
  position: z.coerce.number().int().min(1).optional(),
  status: z.enum(WAITLIST_STATUSES).default('Waiting'),
  bookingId: optionalId,
  notes: z.string().trim().max(1000).default(''),
});

export const waitlistSchema = waitlistInputSchema.extend({
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const bookingSettingsSchema = z.object({
  reservationExpiryHours: z.coerce.number().int().min(1).max(720).default(48),
  autoExpireReservations: z.boolean().default(true),
  autoPromoteWaitlist: z.boolean().default(false),
  requireBookingPayment: z.boolean().default(false),
  bookingSequence: z.coerce.number().int().min(1).default(26),
  reservationSequence: z.coerce.number().int().min(1).default(11),
});

export const bookingDataSchema = z.object({
  bookings: z.array(bookingSchema),
  reservations: z.array(reservationSchema),
  payments: z.array(bookingPaymentSchema),
  activities: z.array(bookingActivitySchema),
  waitlist: z.array(waitlistSchema),
  settings: bookingSettingsSchema,
});

export {
  bookingInputSchema as bookingFormSchema,
  reservationInputSchema as reservationFormSchema,
  bookingPaymentInputSchema as paymentInputSchema,
  bookingPaymentSchema as paymentSchema,
};
