import { billingDemoData } from '@/features/billing/data/billingMockData';
import { bookingDemoData } from '@/features/bookings/data/bookingDemoData';
import { checkInOutDemoData } from '@/features/check-in-out/data/checkInOutDemoData';
import { residentDemoData } from '@/features/residents/data/residentDemoData';
import { roomDemoData } from '@/features/rooms/data/roomDemoData';

import { paymentDataSchema } from '../schemas/paymentSchemas';

const createdAt = '2026-12-20T10:00:00.000Z';
const updatedAt = '2026-12-28T08:00:00.000Z';
const pad = (value) => String(value).padStart(4, '0');
const isoAt = (date, hour = 11) => `${date}T${String(hour).padStart(2, '0')}:00:00.000Z`;
const methods = ['UPI', 'Bank Transfer', 'Debit Card', 'Cash', 'Cheque'];

function hierarchy(allocation) {
  const resident = residentDemoData.find((item) => item.id === allocation.residentId);
  return {
    propertyId: allocation.propertyId,
    buildingId: allocation.buildingId,
    floorId: allocation.floorId,
    roomId: allocation.roomId,
    bedId: allocation.bedId,
    residentId: allocation.residentId,
    residentName: resident?.fullName ?? allocation.residentName,
    allocationId: allocation.id,
  };
}

const payments = billingDemoData.invoices.map((invoice, index) => {
  const completed = index % 4 === 0 || index % 4 === 1;
  const cancelled = index === 44 || index === 47 || index % 4 === 3;
  const failed = index === 10;
  const status = failed ? 'Failed' : cancelled ? (index === 44 ? 'Cancelled' : 'Reversed') : completed ? 'Completed' : 'Pending';
  const amount = Math.max(1, index % 4 === 1
    ? Math.round(invoice.totalAmount * 0.6)
    : invoice.totalAmount);
  const paymentDate = index < 32
    ? `2026-12-${String(2 + (index % 20)).padStart(2, '0')}`
    : `2026-11-${String(6 + (index % 18)).padStart(2, '0')}`;
  return {
    id: `PAY-2026-${pad(index + 1)}`,
    paymentNumber: `PAY-2026-${pad(index + 1)}`,
    ...hierarchy(roomDemoData.allocations.find((item) => item.id === invoice.allocationId)),
    category: ['Monthly Rent', 'Electricity Charges', 'Maintenance Charges', 'Mess/Food Charges', 'Water Charges'][index % 5],
    receiptNumber: `RCT-2026-${pad(index + 1)}`,
    residentCode: residentDemoData.find((item) => item.id === invoice.residentId)?.residentId ?? invoice.residentId,
    mobile: residentDemoData.find((item) => item.id === invoice.residentId)?.mobile ?? '',
    collectedBy: 'Property Manager',
    invoiceId: invoice.id,
    amount,
    currency: 'INR',
    paymentDate,
    paymentMethod: methods[index % methods.length],
    status,
    reference: `PAYREF-${7000 + index}`,
    transactionReference: `TXN-2026-${pad(1000 + index)}`,
    notes: status === 'Completed' ? 'Invoice payment recorded.' : `${status} demo payment.`,
    cancelledAt: status === 'Cancelled' ? isoAt('2026-12-27') : '',
    reversedAt: status === 'Reversed' ? isoAt('2026-12-26') : '',
    cancellationReason: status === 'Cancelled' ? 'Payment correction requested.' : status === 'Reversed' ? 'Demo reversal.' : '',
    createdAt: isoAt(paymentDate, 9),
    updatedAt,
  };
});

const allocations = payments.map((payment, index) => ({
  id: `PAL-2026-${pad(index + 1)}`,
  paymentId: payment.id,
  invoiceId: payment.invoiceId,
  amount: payment.amount,
  allocatedAt: isoAt(payment.paymentDate, 12),
  status: payment.status === 'Completed' ? 'Confirmed' : 'Reversed',
  reversedAt: payment.status === 'Completed' ? '' : isoAt('2026-12-26'),
  createdAt: isoAt(payment.paymentDate, 12),
  updatedAt,
}));

const receipts = payments.map((payment, index) => ({
  id: `RCT-2026-${pad(index + 1)}`,
  receiptNumber: `RCT-2026-${pad(index + 1)}`,
  paymentId: payment.id,
  invoiceId: payment.invoiceId,
  residentId: payment.residentId,
  residentName: payment.residentName,
  propertyId: payment.propertyId,
  amount: payment.amount,
  currency: 'INR',
  paymentMethod: payment.paymentMethod,
  paymentDate: payment.paymentDate,
  issuedAt: isoAt(payment.paymentDate, 13),
  status: payment.status === 'Completed' ? 'Generated' : payment.status === 'Cancelled' ? 'Cancelled' : 'Void',
  reference: `RECEIPT-${payment.id}`,
  notes: payment.status === 'Completed' ? 'System-generated payment receipt.' : 'Receipt voided with payment lifecycle.',
  createdAt: isoAt(payment.paymentDate, 13),
  updatedAt,
}));

const deposits = roomDemoData.allocations.slice(0, 30).map((allocation, index) => {
  const booking = bookingDemoData.bookings.find((item) => item.residentId === allocation.residentId);
  const checkIn = checkInOutDemoData.checkIns.find((item) => item.residentId === allocation.residentId);
  return {
    id: `DEP-2026-${pad(index + 1)}`,
    depositNumber: `DEP-2026-${pad(index + 1)}`,
    ...hierarchy(allocation),
    bookingId: booking?.id ?? '',
    checkInId: checkIn?.id ?? '',
    checkOutId: checkInOutDemoData.checkOuts.find((item) => item.residentId === allocation.residentId)?.id ?? '',
    expectedAmount: allocation.securityDeposit,
    currency: 'INR',
    depositDate: allocation.allocationDate,
    status: index === 29 ? 'Cancelled' : index < 4 ? 'Settled' : 'Active',
    notes: index === 29 ? 'Deposit record corrected and cancelled.' : 'Security deposit linked to room allocation.',
    createdAt,
    updatedAt,
  };
});

const depositCollections = deposits.map((deposit, index) => ({
  id: `DCL-2026-${pad(index + 1)}`,
  depositId: deposit.id,
  amount: index % 7 === 0 ? 6000 : deposit.expectedAmount,
  collectionDate: deposit.depositDate,
  paymentMethod: methods[index % methods.length],
  reference: `DEPREF-${8000 + index}`,
  status: deposit.status === 'Cancelled' ? 'Cancelled' : 'Collected',
  notes: index % 7 === 0 ? 'Partial security-deposit collection.' : 'Full security-deposit collection.',
  createdAt,
  updatedAt,
}));

deposits.forEach((deposit, index) => {
  const payment = payments[index];
  const receipt = receipts[index];
  const collection = depositCollections[index];
  const completed = deposit.status !== 'Cancelled';
  Object.assign(payment, {
    ...hierarchy(roomDemoData.allocations.find((item) => item.id === deposit.allocationId)),
    category: 'Security Deposit',
    invoiceId: '',
    amount: collection.amount,
    status: completed ? 'Completed' : 'Cancelled',
    cancelledAt: completed ? '' : isoAt('2026-12-27'),
    reversedAt: '',
    notes: 'Refundable security-deposit collection.',
    receiptNumber: receipt.receiptNumber,
    receiptId: receipt.id,
  });
  Object.assign(receipt, {
    residentId: deposit.residentId,
    residentName: deposit.residentName,
    propertyId: deposit.propertyId,
    invoiceId: '',
    amount: collection.amount,
    status: completed ? 'Generated' : 'Cancelled',
    notes: 'Receipt for refundable security-deposit collection.',
  });
  Object.assign(collection, {
    paymentId: payment.id,
    receiptNumber: receipt.receiptNumber,
  });
  Object.assign(allocations[index], {
    status: 'Reversed',
    reversedAt: isoAt('2026-12-27'),
  });
});

const deductionCategories = ['Damage', 'Cleaning', 'Outstanding Dues', 'Notice Period', 'Other'];
const depositDeductions = deposits.slice(0, 15).map((deposit, index) => ({
  id: `DED-2026-${pad(index + 1)}`,
  depositId: deposit.id,
  residentId: deposit.residentId,
  residentName: deposit.residentName,
  propertyId: deposit.propertyId,
  category: deductionCategories[index % deductionCategories.length],
  description: ['Wall repair', 'Move-out cleaning', 'Outstanding utility charge', 'Short notice charge', 'Lock replacement'][index % 5],
  amount: 250 + (index % 4) * 250,
  deductionDate: '2025-12-15',
  status: index % 4 === 1 ? 'Pending' : index % 4 === 2 ? 'Rejected' : 'Approved',
  supportingCheckOutId: deposit.checkOutId,
  approvedAt: index % 4 === 1 || index % 4 === 2 ? '' : isoAt('2025-12-16'),
  rejectedAt: index % 4 === 2 ? isoAt('2025-12-16') : '',
  decisionReason: index % 4 === 2 ? 'Charge not supported by evidence.' : index % 4 === 1 ? '' : 'Approved from checkout records.',
  notes: 'Deduction linked to the historical checkout workflow.',
  createdAt: '2025-12-15T10:00:00.000Z',
  updatedAt,
}));

const refundStatuses = ['Completed', 'Completed', 'Approved', 'Pending', 'Rejected', 'Cancelled', 'Completed', 'Approved', 'Pending', 'Rejected'];
const refunds = deposits.slice(0, 10).map((deposit, index) => {
  const amount = 1000 + (index % 3) * 500;
  const status = refundStatuses[index];
  return {
    id: `RFD-2026-${pad(index + 1)}`,
    refundNumber: `RFD-2026-${pad(index + 1)}`,
    depositId: deposit.id,
    residentId: deposit.residentId,
    residentName: deposit.residentName,
    propertyId: deposit.propertyId,
    settlementId: ['Completed', 'Approved'].includes(status) ? `STL-2026-${pad(index + 1)}` : '',
    amount,
    refundDate: '2025-12-20',
    paymentMethod: index % 2 ? 'Bank Transfer' : 'UPI',
    reference: `RFDREF-${9000 + index}`,
    status,
    approvedAt: ['Approved', 'Completed'].includes(status) ? isoAt('2025-12-19') : '',
    completedAt: status === 'Completed' ? isoAt('2025-12-20') : '',
    rejectedAt: status === 'Rejected' ? isoAt('2025-12-19') : '',
    cancelledAt: status === 'Cancelled' ? isoAt('2025-12-19') : '',
    decisionReason: status === 'Rejected' ? 'Bank details could not be verified.' : status === 'Cancelled' ? 'Refund request withdrawn.' : '',
    notes: 'Security-deposit refund workflow record.',
    createdAt: '2025-12-18T10:00:00.000Z',
    updatedAt,
  };
});

const settlements = refunds
  .filter((refund) => refund.settlementId)
  .map((refund) => {
    const deposit = deposits.find((item) => item.id === refund.depositId);
    return {
      id: refund.settlementId,
      settlementNumber: refund.settlementId,
      depositId: deposit.id,
      residentId: deposit.residentId,
      propertyId: deposit.propertyId,
      allocationId: deposit.allocationId,
      checkOutId: deposit.checkOutId,
      settlementDate: '2025-12-20',
      status: refund.status === 'Completed' ? 'Completed' : 'Draft',
      notes: 'Deposit settlement linked to the refund workflow.',
      createdAt: '2025-12-18T10:00:00.000Z',
      updatedAt,
    };
  });

const activities = payments.slice(0, 20).map((payment, index) => ({
  id: `payment-activity-${pad(index + 1)}`,
  paymentId: payment.id,
  invoiceId: payment.invoiceId,
  residentId: payment.residentId,
  propertyId: payment.propertyId,
  type: payment.status === 'Cancelled' ? 'payment-cancelled' : payment.status === 'Reversed' ? 'payment-reversed' : 'payment-added',
  title: payment.status === 'Completed' ? 'Payment received' : `Payment ${payment.status.toLowerCase()}`,
  description: `${payment.paymentNumber} was ${payment.status.toLowerCase()} for ${payment.residentName}.`,
  details: { amount: payment.amount, paymentMethod: payment.paymentMethod },
  at: payment.createdAt,
  by: 'Property Manager',
}));

const parsed = paymentDataSchema.parse({
  payments,
  allocations,
  receipts,
  deposits,
  depositCollections,
  depositDeductions,
  refunds,
  settlements,
  activities,
  settings: {
    paymentSequence: 51,
    receiptSequence: 51,
    depositSequence: 31,
    refundSequence: 11,
    settlementSequence: 11,
  },
});

export const paymentMockData = Object.freeze(parsed);
export const paymentDemoData = paymentMockData;
export default paymentMockData;
