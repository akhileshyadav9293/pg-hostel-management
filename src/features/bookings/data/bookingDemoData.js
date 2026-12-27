import { residentDemoData } from '@/features/residents/data/residentDemoData';
import { roomDemoData } from '@/features/rooms/data/roomDemoData';

import { bookingDataSchema } from '../schemas/bookingSchemas';

const residents = residentDemoData;
const beds = roomDemoData.beds;
const allocations = roomDemoData.allocations;
const madeAt = '2026-12-20T10:00:00.000Z';
const person = (index) => residents[index - 1];

function hierarchyForBed(bed) {
  return {
    propertyId: bed.propertyId,
    buildingId: bed.buildingId,
    floorId: bed.floorId,
    roomId: bed.roomId,
    bedId: bed.id,
  };
}

function bookingRecord(index) {
  const specialResident = index === 23 ? 33 : index === 24 ? 34 : index === 25 ? 35 : index;
  const resident = person(specialResident);
  const allocation = allocations.find((item) => item.residentId === resident.id);
  const bed = index === 23 ? beds[40] : index === 24 ? beds[32] : index === 25 ? beds[42] : beds.find((item) => item.id === allocation?.bedId);
  const status = index === 21 ? 'Cancelled' : index === 22 ? 'Expired' : index === 23 ? 'Pending' : index === 24 ? 'Confirmed' : index === 25 ? 'Waitlisted' : 'Checked In';
  const bookingDate = `2026-${String(((index - 1) % 9) + 1).padStart(2, '0')}-${String(((index - 1) % 20) + 1).padStart(2, '0')}`;
  const expectedCheckInDate = allocation?.allocationDate ?? `2027-01-${String(2 + (index % 5)).padStart(2, '0')}`;
  const bookingAmount = 2000 + (index % 3) * 500;
  const additionalCharges = 500;
  const discount = index % 4 === 0 ? 250 : 0;
  const finalAmount = bookingAmount + additionalCharges - discount;
  const intendedPaid = status === 'Expired' ? 1000 : 2500 + (index % 2) * 500;
  return {
    id: `BKG-2026-${String(index).padStart(4, '0')}`,
    ...hierarchyForBed(bed),
    ...(index === 25 && { bedId: '', roomId: '' }),
    residentId: resident.id,
    residentName: resident.fullName,
    residentPhone: resident.mobile,
    bookingDate,
    expectedCheckInDate,
    checkInDate: status === 'Checked In' ? allocation.allocationDate : '',
    expectedCheckOutDate: `2027-${String(((index - 1) % 6) + 1).padStart(2, '0')}-28`,
    expiryDate: status === 'Expired' ? '2026-12-18' : '',
    stayType: index % 4 === 0 ? 'Long Term' : 'Monthly',
    monthlyRent: allocation?.monthlyRent ?? bed.monthlyRent,
    securityDeposit: allocation?.securityDeposit ?? bed.securityDeposit,
    bookingAmount,
    additionalCharges,
    discount,
    finalAmount,
    amountPaid: Math.min(finalAmount, intendedPaid),
    paymentStatus: status === 'Expired' ? 'Partial' : 'Paid',
    status,
    reservationId: index <= 7 ? `RSV-2026-${String(index).padStart(4, '0')}` : index === 24 ? 'RSV-2026-0010' : '',
    source: ['Walk-in', 'Website', 'Phone', 'Referral', 'Social Media'][index % 5],
    notes: index === 21 ? 'Cancelled after the resident chose a different property.' : 'Identity and move-in preferences were verified by the property team.',
    createdAt: `${bookingDate}T10:00:00.000Z`,
    updatedAt: madeAt,
  };
}

const bookings = Array.from({ length: 25 }, (_, index) => bookingRecord(index + 1));

const reservations = Array.from({ length: 10 }, (_, index) => {
  const number = index + 1;
  const converted = number <= 7;
  const historicalCancelled = number === 8;
  const historicalExpired = number === 9;
  const resident = person(number <= 7 ? number : number === 8 ? 33 : number === 9 ? 35 : 34);
  const bed = converted
    ? beds.find((item) => item.id === allocations.find((allocation) => allocation.residentId === resident.id)?.bedId)
    : beds[number === 8 ? 33 : number === 9 ? 34 : 32];
  const booking = converted ? bookings[number - 1] : number === 10 ? bookings[23] : null;
  const startDate = number <= 7 ? booking.bookingDate : number === 8 ? '2026-11-10' : number === 9 ? '2026-11-20' : '2026-12-24';
  const expiresAt = number === 8
    ? '2026-11-13T10:00:00.000Z'
    : number === 9
      ? '2026-11-23T10:00:00.000Z'
      : number === 10
        ? '2026-12-31T10:00:00.000Z'
        : `${startDate.slice(0, 8)}${String(Math.min(28, Number(startDate.slice(-2)) + 3)).padStart(2, '0')}T10:00:00.000Z`;
  return {
    id: `RSV-2026-${String(number).padStart(4, '0')}`,
    bookingId: booking?.id ?? '',
    ...hierarchyForBed(bed),
    residentId: resident.id,
    residentName: resident.fullName,
    residentPhone: resident.mobile,
    startDate,
    expiresAt,
    expectedCheckInDate: converted ? booking.expectedCheckInDate : startDate,
    reservationAmount: 2000,
    status: converted ? 'Converted' : historicalCancelled ? 'Cancelled' : historicalExpired ? 'Expired' : 'Active',
    notes: converted ? 'Converted to a resident allocation at check-in.' : number === 10 ? 'Current demo reservation held for year-end move-in.' : 'Historical reservation retained for audit.',
    cancelledAt: historicalCancelled ? '2026-11-12T14:30:00.000Z' : '',
    expiredAt: historicalExpired ? expiresAt : '',
    convertedAt: converted ? `${booking.checkInDate}T10:00:00.000Z` : '',
    createdAt: `${startDate}T10:00:00.000Z`,
    updatedAt: madeAt,
  };
});

const payments = bookings.slice(0, 20).map((booking, index) => ({
  id: `booking-payment-${String(index + 1).padStart(3, '0')}`,
  bookingId: booking.id,
  reservationId: booking.reservationId,
  residentId: booking.residentId,
  amount: booking.amountPaid,
  type: 'Booking Amount',
  method: ['UPI', 'Card', 'Bank Transfer', 'Cash'][index % 4],
  status: 'Paid',
  paidAt: `${booking.bookingDate}T11:15:00.000Z`,
  reference: `TXN-BKG-${String(41001 + index)}`,
  notes: 'Booking advance received.',
  createdAt: `${booking.bookingDate}T11:15:00.000Z`,
  updatedAt: `${booking.bookingDate}T11:15:00.000Z`,
}));

const activities = bookings.map((booking, index) => ({
  id: `booking-activity-${String(index + 1).padStart(3, '0')}`,
  bookingId: booking.id,
  reservationId: booking.reservationId,
  residentId: booking.residentId,
  type: booking.status === 'Checked In'
    ? 'checked-in'
    : booking.status === 'Pending'
      ? 'created'
      : booking.status === 'Waitlisted'
        ? 'waitlisted'
        : booking.status.toLowerCase(),
  title: booking.status === 'Checked In' ? 'Booking checked in' : `Booking ${booking.status.toLowerCase()}`,
  description: `${booking.id} for ${booking.residentName} is ${booking.status.toLowerCase()}.`,
  details: { bedId: booking.bedId, propertyId: booking.propertyId },
  at: booking.updatedAt,
  by: 'Property Manager',
}));

const waitlistResidents = [33, 35, 36, 30, 31];
const waitlist = waitlistResidents.map((residentNumber, index) => {
  const resident = person(residentNumber);
  const targetBed = beds[40 + index];
  return {
    id: `waitlist-${String(index + 1).padStart(3, '0')}`,
    propertyId: targetBed.propertyId,
    buildingId: targetBed.buildingId,
    floorId: targetBed.floorId,
    roomId: targetBed.roomId,
    bedId: '',
    residentId: resident.id,
    residentName: resident.fullName,
    residentPhone: resident.mobile,
    preferredCheckInDate: `2027-01-${String(3 + index * 4).padStart(2, '0')}`,
    priority: index === 0 ? 1 : index === 1 ? 2 : 1,
    position: index + 1,
    status: 'Waiting',
    bookingId: '',
    notes: 'Waiting for a matching bed in the preferred room type.',
    createdAt: `2026-12-${String(15 + index).padStart(2, '0')}T09:30:00.000Z`,
    updatedAt: madeAt,
  };
});

export const bookingDemoData = bookingDataSchema.parse({
  bookings,
  reservations,
  payments,
  activities,
  waitlist,
  settings: {
    reservationExpiryHours: 48,
    autoExpireReservations: true,
    autoPromoteWaitlist: false,
    requireBookingPayment: false,
    bookingSequence: 26,
    reservationSequence: 11,
  },
});

export const demoBookings = bookingDemoData.bookings;
export const demoReservations = bookingDemoData.reservations;
export const demoBookingPayments = bookingDemoData.payments;
export const demoBookingActivities = bookingDemoData.activities;
export const demoWaitlist = bookingDemoData.waitlist;
export default bookingDemoData;
