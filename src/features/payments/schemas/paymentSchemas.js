import { z } from 'zod';

export const PAYMENT_STATUSES = ['Pending', 'Completed', 'Failed', 'Cancelled', 'Reversed'];
export const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'NEFT', 'IMPS', 'RTGS', 'Debit Card', 'Credit Card', 'Cheque', 'Other'];
export const ALLOCATION_STATUSES = ['Allocated', 'Confirmed', 'Reversed'];
export const RECEIPT_STATUSES = ['Generated', 'Void', 'Cancelled'];
export const DEPOSIT_STATUSES = ['Active', 'Settled', 'Cancelled'];
export const DEDUCTION_STATUSES = ['Pending', 'Approved', 'Rejected'];
export const REFUND_STATUSES = ['Draft', 'Pending Approval', 'Pending', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];
export const SETTLEMENT_STATUSES = ['Draft', 'Completed'];

const id = z.string().trim().min(1, 'ID is required');
const optionalId = z.string().trim().default('');
const timestamp = z.string().trim().min(1, 'Timestamp is required');
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid YYYY-MM-DD date');
const money = z.coerce.number().nonnegative('Amount cannot be negative').default(0);
const positiveMoney = z.coerce.number().positive('Amount must be greater than zero');
const optionalTimestamp = z.string().trim().default('');

const identity = {
  propertyId: id,
  buildingId: optionalId,
  floorId: optionalId,
  roomId: optionalId,
  bedId: optionalId,
  residentId: id,
  residentName: z.string().trim().min(1).max(120),
  allocationId: optionalId,
  bookingId: optionalId,
  checkInId: optionalId,
};

export const paymentInputSchema = z.object({
  ...identity,
  invoiceId: optionalId,
  category: z.string().trim().min(1).default('Rent / Charges'),
  amount: positiveMoney,
  currency: z.literal('INR').default('INR'),
  paymentDate: date,
  paymentMethod: z.enum(PAYMENT_METHODS),
  status: z.enum(PAYMENT_STATUSES).default('Completed'),
  reference: z.string().trim().max(160).default(''),
  transactionReference: z.string().trim().max(160).default(''),
  residentCode: z.string().trim().default(''),
  mobile: z.string().trim().default(''),
  collectedBy: z.string().trim().default('Property Manager'),
  bankName: z.string().trim().max(120).default(''),
  chequeNumber: z.string().trim().max(120).default(''),
  chequeDate: optionalTimestamp,
  upiReference: z.string().trim().max(160).default(''),
  accountReference: z.string().trim().max(80).default(''),
  notes: z.string().trim().max(1000).default(''),
  submissionId: z.string().trim().default(''),
});

export const paymentSchema = paymentInputSchema.extend({
  id,
  paymentNumber: z.string().trim().min(1),
  category: z.string().trim().default('Rent / Charges'),
  receiptNumber: z.string().trim().default(''),
  receiptId: optionalId,
  residentCode: z.string().trim().default(''),
  mobile: z.string().trim().default(''),
  collectedBy: z.string().trim().default('Property Manager'),
  cancelledAt: optionalTimestamp,
  reversedAt: optionalTimestamp,
  cancellationReason: z.string().trim().max(500).default(''),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const paymentAllocationInputSchema = z.object({
  paymentId: id,
  invoiceId: id,
  amount: positiveMoney,
  allocatedAt: timestamp,
  status: z.enum(ALLOCATION_STATUSES).default('Allocated'),
});

export const paymentAllocationSchema = paymentAllocationInputSchema.extend({
  id,
  reversedAt: optionalTimestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const receiptInputSchema = z.object({
  paymentId: id,
  invoiceId: optionalId,
  residentId: id,
  residentName: z.string().trim().min(1).max(120),
  propertyId: id,
  amount: positiveMoney,
  currency: z.literal('INR').default('INR'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  paymentDate: date,
  issuedAt: timestamp,
  status: z.enum(RECEIPT_STATUSES).default('Generated'),
  reference: z.string().trim().max(160).default(''),
  notes: z.string().trim().max(1000).default(''),
});

export const receiptSchema = receiptInputSchema.extend({
  id,
  receiptNumber: z.string().trim().min(1),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const depositInputSchema = z.object({
  ...identity,
  checkOutId: optionalId,
  expectedAmount: positiveMoney,
  currency: z.literal('INR').default('INR'),
  depositDate: date,
  status: z.enum(DEPOSIT_STATUSES).default('Active'),
  notes: z.string().trim().max(1000).default(''),
});

export const depositSchema = depositInputSchema.extend({
  id,
  depositNumber: z.string().trim().min(1),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const depositCollectionInputSchema = z.object({
  depositId: id,
  amount: positiveMoney,
  collectionDate: date,
  paymentMethod: z.enum(PAYMENT_METHODS),
  reference: z.string().trim().max(160).default(''),
  status: z.enum(['Collected', 'Cancelled']).default('Collected'),
  notes: z.string().trim().max(500).default(''),
});

export const depositCollectionSchema = depositCollectionInputSchema.extend({
  id,
  paymentId: optionalId,
  receiptNumber: z.string().trim().default(''),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const depositDeductionInputSchema = z.object({
  depositId: id,
  category: z.enum(['Damage', 'Cleaning', 'Outstanding Dues', 'Notice Period', 'Other']),
  description: z.string().trim().min(1).max(500),
  amount: positiveMoney,
  deductionDate: date,
  status: z.enum(DEDUCTION_STATUSES).default('Pending'),
  supportingCheckOutId: optionalId,
  notes: z.string().trim().max(500).default(''),
});

export const depositDeductionSchema = depositDeductionInputSchema.extend({
  id,
  residentId: optionalId,
  residentName: z.string().trim().default(''),
  propertyId: optionalId,
  approvedAt: optionalTimestamp,
  rejectedAt: optionalTimestamp,
  decisionReason: z.string().trim().max(500).default(''),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const refundInputSchema = z.object({
  depositId: id,
  settlementId: optionalId,
  amount: positiveMoney,
  refundDate: date,
  requestDate: date.optional(),
  reason: z.string().trim().min(1, 'Refund reason is required').max(500).default('Deposit settlement refund'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  reference: z.string().trim().max(160).default(''),
  status: z.enum(REFUND_STATUSES).default('Pending'),
  notes: z.string().trim().max(1000).default(''),
});

export const refundSchema = refundInputSchema.extend({
  id,
  refundNumber: z.string().trim().min(1),
  residentId: optionalId,
  residentName: z.string().trim().default(''),
  propertyId: optionalId,
  approvedAt: optionalTimestamp,
  completedAt: optionalTimestamp,
  rejectedAt: optionalTimestamp,
  cancelledAt: optionalTimestamp,
  decisionReason: z.string().trim().max(500).default(''),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const settlementInputSchema = z.object({
  depositId: id,
  residentId: id,
  propertyId: id,
  allocationId: optionalId,
  checkOutId: optionalId,
  settlementDate: date,
  status: z.enum(SETTLEMENT_STATUSES).default('Draft'),
  notes: z.string().trim().max(1000).default(''),
});

export const settlementSchema = settlementInputSchema.extend({
  id,
  settlementNumber: z.string().trim().min(1),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const paymentActivityInputSchema = z.object({
  paymentId: optionalId,
  receiptId: optionalId,
  depositId: optionalId,
  deductionId: optionalId,
  refundId: optionalId,
  settlementId: optionalId,
  invoiceId: optionalId,
  residentId: optionalId,
  propertyId: optionalId,
  type: z.enum([
    'payment-added', 'payment-updated', 'payment-cancelled', 'payment-reversed',
    'payment-allocated', 'receipt-generated', 'deposit-added', 'collection-added',
    'deduction-added', 'deduction-approved', 'deduction-rejected', 'refund-created',
    'refund-approved', 'refund-rejected', 'refund-completed', 'refund-cancelled',
    'settlement-created', 'settings-updated', 'reset',
  ]),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  details: z.record(z.string(), z.unknown()).default({}),
});

export const paymentActivitySchema = paymentActivityInputSchema.extend({
  id,
  at: timestamp,
  by: z.string().trim().min(1).max(120).default('Property Manager'),
});

export const paymentSettingsSchema = z.object({
  currency: z.literal('INR').default('INR'),
  currencySymbol: z.string().trim().default('₹'),
  paymentPrefix: z.string().trim().min(1).default('PAY'),
  paymentSequence: z.coerce.number().int().min(1).default(51),
  receiptPrefix: z.string().trim().min(1).default('RCT'),
  receiptSequence: z.coerce.number().int().min(1).default(51),
  depositPrefix: z.string().trim().min(1).default('DEP'),
  depositSequence: z.coerce.number().int().min(1).default(31),
  refundPrefix: z.string().trim().min(1).default('RFD'),
  refundSequence: z.coerce.number().int().min(1).default(11),
  settlementPrefix: z.string().trim().min(1).default('STL'),
  settlementSequence: z.coerce.number().int().min(1).default(11),
  autoGenerateReceipt: z.boolean().default(true),
  requireDeductionApproval: z.boolean().default(true),
  requireRefundApproval: z.boolean().default(true),
  refundApprovalRequired: z.boolean().default(true),
  deductionApprovalRequired: z.boolean().default(true),
  receiptFooter: z.string().trim().default('Payment received. Thank you.'),
  paymentMethods: z.array(z.string()).default([...PAYMENT_METHODS]),
  paymentCategories: z.array(z.string()).default(['Monthly Rent', 'Booking Amount', 'Security Deposit', 'Electricity Charges', 'Water Charges', 'Maintenance Charges', 'Mess/Food Charges', 'Late Payment Fee', 'Damage Charges', 'Other Charges']),
  organizationName: z.string().trim().default('Haven PG & Hostel Management'),
  contactNumber: z.string().trim().default('+91 98765 43210'),
  organizationAddress: z.string().trim().default('Vijay Nagar, Indore, Madhya Pradesh'),
  receiptTerms: z.string().trim().default('This receipt acknowledges payment subject to allocation verification.'),
});

export const paymentDataSchema = z.object({
  payments: z.array(paymentSchema),
  allocations: z.array(paymentAllocationSchema),
  receipts: z.array(receiptSchema),
  deposits: z.array(depositSchema),
  depositCollections: z.array(depositCollectionSchema),
  depositDeductions: z.array(depositDeductionSchema),
  refunds: z.array(refundSchema),
  settlements: z.array(settlementSchema),
  activities: z.array(paymentActivitySchema),
  settings: paymentSettingsSchema,
});
