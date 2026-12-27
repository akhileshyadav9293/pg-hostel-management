import { z } from 'zod';

export const INVOICE_STATUSES = ['Draft', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled', 'Voided'];
export const INVOICE_ITEM_TYPES = ['Monthly Rent', 'Prorated Rent', 'Additional Charge', 'Recurring Charge', 'Late Fee', 'Discount', 'Adjustment', 'Deposit'];
export const CHARGE_STATUSES = ['Pending', 'Billed', 'Waived', 'Cancelled'];
export const RECURRING_FREQUENCIES = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Custom'];
export const LATE_FEE_TYPES = ['Flat', 'Percentage'];

const id = z.string().trim().min(1, 'ID is required');
const optionalId = z.string().trim().default('');
const timestamp = z.string().trim().min(1, 'Timestamp is required');
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid YYYY-MM-DD date');
const optionalDate = z.string().trim().refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Use a valid YYYY-MM-DD date').default('');
const money = z.coerce.number().nonnegative('Amount cannot be negative').default(0);

const hierarchy = {
  propertyId: id,
  buildingId: optionalId,
  floorId: optionalId,
  roomId: optionalId,
  bedId: optionalId,
};
const identity = {
  ...hierarchy,
  residentId: id,
  residentName: z.string().trim().min(1).max(120),
  allocationId: optionalId,
  bookingId: optionalId,
  checkInId: optionalId,
};

export const invoiceLineItemInputSchema = z.object({
  description: z.string().trim().min(1, 'Description is required').max(240),
  type: z.enum(INVOICE_ITEM_TYPES),
  quantity: z.coerce.number().positive('Quantity must be greater than zero').default(1),
  unitPrice: money,
  amount: money.optional(),
  sourceType: z.enum(['Manual', 'Monthly Rent', 'Proration', 'Additional Charge', 'Recurring Rule', 'Late Fee', 'Settlement']).default('Manual'),
  sourceId: optionalId,
  recurringRuleId: optionalId,
  chargeCode: z.string().trim().default(''),
  status: z.enum(['Active', 'Cancelled']).default('Active'),
});
export const invoiceLineItemSchema = invoiceLineItemInputSchema.extend({
  id,
  invoiceId: optionalId,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const demoPaymentAllocationSchema = z.object({
  id,
  invoiceId: id,
  amount: z.coerce.number().positive('Allocation amount must be greater than zero'),
  allocatedAt: timestamp,
  status: z.enum(['Allocated', 'Confirmed', 'Reversed']).default('Allocated'),
  adapter: z.enum(['demo-read-only', 'payment-store']).default('demo-read-only'),
  reference: z.string().trim().max(120).default(''),
  readOnly: z.boolean().default(true),
});

export const invoiceInputSchema = z.object({
  ...identity,
  invoiceNumber: z.string().trim().min(1).default(''),
  periodStart: date,
  periodEnd: date,
  invoiceDate: date,
  dueDate: date,
  currency: z.literal('INR').default('INR'),
  lifecycleStatus: z.enum(['Draft', 'Issued', 'Cancelled']).default('Draft'),
  status: z.enum(INVOICE_STATUSES).default('Draft'),
  lineItems: z.array(invoiceLineItemSchema),
  subtotal: money,
  discount: money,
  taxRate: z.coerce.number().min(0).max(100).default(0),
  taxMode: z.enum(['Inclusive', 'Exclusive']).default('Exclusive'),
  taxAmount: money,
  totalAmount: money,
  paidAmount: money,
  balance: money,
  balanceAmount: money,
  paymentAllocations: z.array(demoPaymentAllocationSchema).default([]),
  notes: z.string().trim().max(1000).default(''),
  issuedAt: z.string().trim().default(''),
  cancelledAt: z.string().trim().default(''),
  cancellationReason: z.string().trim().max(500).default(''),
}).superRefine((invoice, context) => {
  if (invoice.periodEnd < invoice.periodStart) {
    context.addIssue({ code: 'custom', path: ['periodEnd'], message: 'Period end cannot be before period start' });
  }
  if (invoice.dueDate < invoice.invoiceDate) {
    context.addIssue({ code: 'custom', path: ['dueDate'], message: 'Due date cannot be before invoice date' });
  }
});
export const invoiceSchema = invoiceInputSchema.extend({
  id: z.string().trim().regex(/^[A-Z]{2,6}-\d{4}-\d{4,}$/, 'Invoice ID must use PREFIX-YYYY-NNNN'),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const additionalChargeInputSchema = z.object({
  ...identity,
  residentId: z.string().trim().default(''),
  residentName: z.string().trim().max(120).default(''),
  allocationId: optionalId,
  name: z.string().trim().min(1).max(160),
  category: z.enum(['Electricity', 'Water', 'Food / Mess', 'Laundry', 'Maintenance', 'Internet', 'Damage Charges', 'Custom Charges']).default('Custom Charges'),
  description: z.string().trim().max(500).default(''),
  chargeCode: z.string().trim().min(1).max(80),
  amount: z.coerce.number().positive('Charge amount must be greater than zero'),
  quantity: z.coerce.number().positive().default(1),
  unitPrice: money,
  frequency: z.enum(['One Time', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Custom']).default('One Time'),
  chargeDate: date,
  periodStart: optionalDate,
  periodEnd: optionalDate,
  status: z.enum(CHARGE_STATUSES).default('Pending'),
  invoiceId: optionalId,
  lineItemId: optionalId,
  recurringRuleId: optionalId,
  isRecurring: z.boolean().default(false),
  sourceType: z.enum(['Manual', 'Recurring Rule', 'Check-Out']).default('Manual'),
  taxable: z.boolean().default(false),
  notes: z.string().trim().max(500).default(''),
});
export const additionalChargeSchema = additionalChargeInputSchema.extend({
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const recurringRuleInputSchema = z.object({
  ...identity,
  residentName: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).default(''),
  chargeCode: z.string().trim().min(1).max(80),
  amount: z.coerce.number().positive('Rule amount must be greater than zero'),
  frequency: z.enum(RECURRING_FREQUENCIES).default('Monthly'),
  dayOfMonth: z.coerce.number().int().min(1).max(28).default(1),
  startDate: date,
  endDate: optionalDate,
  active: z.boolean().default(true),
  lastGeneratedAt: z.string().trim().default(''),
  lastGeneratedPeriod: z.string().trim().default(''),
  taxable: z.boolean().default(false),
  notes: z.string().trim().max(500).default(''),
});
export const recurringRuleSchema = recurringRuleInputSchema.extend({
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const lateFeeConfigInputSchema = z.object({
  propertyId: id,
  name: z.string().trim().min(1).max(160),
  type: z.enum(LATE_FEE_TYPES).default('Flat'),
  value: z.coerce.number().positive('Late fee must be greater than zero'),
  gracePeriodDays: z.coerce.number().int().min(0).max(90).default(3),
  maxAmount: money,
  frequency: z.enum(['One Time', 'Daily', 'Per Week']).default('One Time'),
  active: z.boolean().default(true),
  dueDay: z.coerce.number().int().min(1).max(28).default(5),
  notes: z.string().trim().max(500).default(''),
});
export const lateFeeConfigSchema = lateFeeConfigInputSchema.extend({
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const billingActivityInputSchema = z.object({
  invoiceId: optionalId,
  additionalChargeId: optionalId,
  recurringRuleId: optionalId,
  lateFeeConfigId: optionalId,
  residentId: optionalId,
  propertyId: optionalId,
  type: z.enum(['created', 'updated', 'issued', 'cancelled', 'charge-added', 'charge-billed', 'rule-created', 'rule-updated', 'late-fee-added', 'settings-updated', 'reset']),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  details: z.record(z.string(), z.unknown()).default({}),
});
export const billingActivitySchema = billingActivityInputSchema.extend({
  id,
  at: timestamp,
  by: z.string().trim().min(1).max(120).default('Property Manager'),
});

export const billingSettingsSchema = z.object({
  defaultDueDay: z.coerce.number().int().min(1).max(28).default(5),
  defaultGracePeriodDays: z.coerce.number().int().min(0).max(90).default(3),
  defaultTaxRate: z.coerce.number().min(0).max(100).default(0),
  prorationMethod: z.enum(['full-month', 'calendar-days', 'fixed-30']).default('calendar-days'),
  invoicePrefix: z.string().trim().min(1).default('INV'),
  invoiceSequence: z.coerce.number().int().min(1).default(51),
  currency: z.literal('INR').default('INR'),
  billingCycle: z.enum(['Monthly', 'Quarterly']).default('Monthly'),
  businessName: z.string().trim().default('Haven PG & Hostel Management'),
  businessAddress: z.string().trim().default('Vijay Nagar, Indore, Madhya Pradesh'),
  contactNumber: z.string().trim().default('+91 98765 43210'),
  businessEmail: z.union([z.email(), z.literal('')]).default('billing@havenhostels.demo'),
  logo: z.string().default(''),
  invoiceFooter: z.string().trim().default('Thank you for choosing Haven.'),
  termsAndConditions: z.string().trim().default('Rent is due on the stated due date. Charges and late fees follow the applicable property policy.'),
  taxEnabled: z.boolean().default(false),
  taxName: z.string().trim().default('GST'),
  taxMode: z.enum(['Exclusive', 'Inclusive']).default('Exclusive'),
  defaultLateFeeType: z.enum(['Flat', 'Percentage', 'Per Day']).default('Flat'),
  lateFeeAmount: money,
  lateFeeMaxAmount: money,
});

export const billingDataSchema = z.object({
  invoices: z.array(invoiceSchema),
  additionalCharges: z.array(additionalChargeSchema),
  recurringRules: z.array(recurringRuleSchema),
  lateFeeConfigs: z.array(lateFeeConfigSchema),
  activities: z.array(billingActivitySchema),
  settings: billingSettingsSchema,
});

export {
  recurringRuleSchema as recurringChargeSchema,
  lateFeeConfigSchema as lateFeeConfigurationSchema,
};
