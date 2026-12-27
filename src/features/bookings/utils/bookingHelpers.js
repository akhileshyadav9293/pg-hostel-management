import { differenceInHours, formatDistanceToNow, parseISO } from 'date-fns';

export function reservationRemaining(expiresAt) {
  if (!expiresAt) return 'No expiry';
  const parsed = parseISO(expiresAt);
  return `${formatDistanceToNow(parsed, { addSuffix: true })}`;
}

export function isExpiryUrgent(expiresAt) {
  return expiresAt ? differenceInHours(parseISO(expiresAt), new Date()) <= 12 : false;
}

export function paymentStatus(bookingAmount, amountPaid) {
  if (amountPaid <= 0) return 'Unpaid';
  if (amountPaid < bookingAmount) return 'Partially Paid';
  return 'Paid';
}

export function bookingTotal({ bookingAmount = 0, additionalCharges = 0, discount = 0 }) {
  return Math.max(0, Number(bookingAmount) + Number(additionalCharges) - Number(discount));
}
