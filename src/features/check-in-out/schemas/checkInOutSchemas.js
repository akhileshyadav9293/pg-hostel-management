import { z } from 'zod';

export const CHECK_IN_STATUSES = ['Scheduled', 'Completed', 'Cancelled'];
export const CHECK_OUT_STATUSES = ['Scheduled', 'Inspected', 'Completed', 'Cancelled'];
export const INSPECTION_STATUSES = ['Pending', 'Completed', 'Failed'];
export const CONDITION_RATINGS = ['Excellent', 'Good', 'Fair', 'Poor', 'Damaged', 'Not Applicable'];
export const INVENTORY_CONDITIONS = ['Good', 'Damaged', 'Missing', 'Not Returned'];
export const KEY_DIRECTIONS = ['Issued', 'Returned'];
export const KEY_STATUSES = ['Handed Over', 'Pending', 'Lost', 'Damaged'];
export const METER_TYPES = ['Electricity', 'Water', 'Gas'];

const id = z.string().trim().min(1, 'ID is required');
const optionalId = z.string().trim().default('');
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid YYYY-MM-DD date');
const optionalDate = z.string().trim().refine(
  (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
  'Use a valid YYYY-MM-DD date',
).default('');
const timestamp = z.string().trim().min(1, 'Timestamp is required');
const time = z.string().trim().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use a valid HH:mm time');
const money = z.coerce.number().nonnegative('Amount cannot be negative').default(0);
const count = z.coerce.number().int().nonnegative('Quantity cannot be negative').default(0);
const reading = z.coerce.number().nonnegative('Meter reading cannot be negative');

const hierarchyFields = {
  propertyId: id,
  buildingId: id,
  floorId: id,
  roomId: id,
  bedId: id,
};

const identityFields = {
  ...hierarchyFields,
  residentId: id,
  residentName: z.string().trim().min(1, 'Resident name is required').max(120),
};

const auditFields = {
  createdAt: timestamp,
  updatedAt: timestamp,
};

export const checkInInputSchema = z.object({
  ...identityFields,
  bookingId: optionalId,
  reservationId: optionalId,
  allocationId: optionalId,
  checkInDate: date,
  checkInTime: time.default('10:00'),
  expectedCheckOutDate: optionalDate,
  handledBy: z.string().trim().min(1, 'Handled by is required').max(120).default('Property Manager'),
  status: z.enum(CHECK_IN_STATUSES).default('Scheduled'),
  identityVerified: z.boolean().default(false),
  agreementSigned: z.boolean().default(false),
  paymentCleared: z.boolean().default(false),
  welcomeKitIssued: z.boolean().default(false),
  advanceReceived: money,
  securityDepositReceived: money,
  notes: z.string().trim().max(1000).default(''),
}).superRefine((record, context) => {
  if (record.expectedCheckOutDate && record.expectedCheckOutDate < record.checkInDate) {
    context.addIssue({ code: 'custom', path: ['expectedCheckOutDate'], message: 'Expected check-out cannot be before check-in' });
  }
  if (record.status === 'Completed' && (!record.identityVerified || !record.agreementSigned || !record.paymentCleared)) {
    context.addIssue({ code: 'custom', path: ['status'], message: 'Identity, agreement and payment verification are required to complete check-in' });
  }
});

export const checkInSchema = checkInInputSchema.extend({
  id: z.string().trim().regex(/^CIN-\d{4}-\d{4,}$/, 'Check-in ID must use CIN-YYYY-NNNN'),
  ...auditFields,
});

export const checkOutInputSchema = z.object({
  ...identityFields,
  checkInId: optionalId,
  allocationId: id,
  noticeDate: optionalDate,
  expectedCheckOutDate: optionalDate,
  checkOutDate: date,
  checkOutTime: time.default('10:00'),
  reason: z.enum(['Lease End', 'Transfer', 'Personal', 'Employment', 'Non Payment', 'Eviction', 'Other']).default('Lease End'),
  handledBy: z.string().trim().min(1, 'Handled by is required').max(120).default('Property Manager'),
  status: z.enum(CHECK_OUT_STATUSES).default('Scheduled'),
  inspectionId: optionalId,
  forwardingAddress: z.string().trim().max(500).default(''),
  dues: money,
  deductions: money,
  refundAmount: money,
  finalSettlementAmount: money,
  inventoryReturned: z.boolean().default(false),
  keysReturned: z.boolean().default(false),
  meterReadingRecorded: z.boolean().default(false),
  notes: z.string().trim().max(1000).default(''),
}).superRefine((record, context) => {
  if (record.noticeDate && record.noticeDate > record.checkOutDate) {
    context.addIssue({ code: 'custom', path: ['noticeDate'], message: 'Notice date cannot be after check-out date' });
  }
  if (record.expectedCheckOutDate && record.noticeDate && record.expectedCheckOutDate < record.noticeDate) {
    context.addIssue({ code: 'custom', path: ['expectedCheckOutDate'], message: 'Expected check-out cannot be before the notice date' });
  }
  if (record.status === 'Completed' && (!record.inspectionId || !record.inventoryReturned || !record.keysReturned || !record.meterReadingRecorded)) {
    context.addIssue({ code: 'custom', path: ['status'], message: 'Inspection, inventory, keys and meter readings are required to complete check-out' });
  }
});

export const checkOutSchema = checkOutInputSchema.extend({
  id: z.string().trim().regex(/^COUT-\d{4}-\d{4,}$/, 'Check-out ID must use COUT-YYYY-NNNN'),
  ...auditFields,
});

export const inspectionItemSchema = z.object({
  id,
  area: z.string().trim().min(1, 'Inspection area is required').max(80),
  condition: z.enum(CONDITION_RATINGS),
  damageFound: z.boolean().default(false),
  estimatedCost: money,
  notes: z.string().trim().max(500).default(''),
});

export const inspectionInputSchema = z.object({
  checkInId: optionalId,
  checkOutId: optionalId,
  ...identityFields,
  type: z.enum(['Check-In', 'Check-Out']),
  inspectionDate: date,
  inspectedBy: z.string().trim().min(1, 'Inspector is required').max(120).default('Property Manager'),
  status: z.enum(INSPECTION_STATUSES).default('Pending'),
  overallCondition: z.enum(CONDITION_RATINGS).default('Good'),
  roomCondition: z.enum(CONDITION_RATINGS).default('Good'),
  furnitureCondition: z.enum(CONDITION_RATINGS).default('Good'),
  electricalCondition: z.enum(CONDITION_RATINGS).default('Good'),
  plumbingCondition: z.enum(CONDITION_RATINGS).default('Good'),
  cleanlinessCondition: z.enum(CONDITION_RATINGS).default('Good'),
  items: z.array(inspectionItemSchema).default([]),
  damageCost: money,
  notes: z.string().trim().max(1000).default(''),
  photos: z.array(z.string().trim().max(2048)).default([]),
}).superRefine((record, context) => {
  if (!record.checkInId && !record.checkOutId) {
    context.addIssue({ code: 'custom', path: ['checkInId'], message: 'Link the inspection to a check-in or check-out' });
  }
  if (record.damageCost > 0 && !record.items.some((item) => item.damageFound)) {
    context.addIssue({ code: 'custom', path: ['damageCost'], message: 'Damage cost requires an item marked as damaged' });
  }
});

export const inspectionSchema = inspectionInputSchema.extend({
  id: z.string().trim().regex(/^INS-\d{4}-\d{4,}$/, 'Inspection ID must use INS-YYYY-NNNN'),
  ...auditFields,
});

export const inventoryReturnInputSchema = z.object({
  checkOutId: id,
  residentId: id,
  propertyId: id,
  roomId: id,
  bedId: id,
  inventoryItemId: id,
  itemName: z.string().trim().min(1, 'Item name is required').max(120),
  category: z.enum(['Furniture', 'Appliance', 'Kitchen', 'Linen', 'Access', 'Other']).default('Other'),
  quantityIssued: z.coerce.number().int().positive('Issued quantity must be greater than zero'),
  quantityReturned: count,
  condition: z.enum(INVENTORY_CONDITIONS).default('Good'),
  damageAmount: money,
  notes: z.string().trim().max(500).default(''),
}).superRefine((record, context) => {
  if (record.quantityReturned > record.quantityIssued) {
    context.addIssue({ code: 'custom', path: ['quantityReturned'], message: 'Returned quantity cannot exceed issued quantity' });
  }
  if (record.condition === 'Missing' || record.condition === 'Not Returned') {
    if (record.quantityReturned !== 0) {
      context.addIssue({ code: 'custom', path: ['quantityReturned'], message: 'Missing or not-returned items cannot have a returned quantity' });
    }
  }
});

export const checkInInventorySchema = z.object({
  id,
  checkInId: id,
  residentId: id,
  propertyId: id,
  roomId: id,
  bedId: id,
  itemName: z.string().trim().min(1),
  quantity: z.coerce.number().int().positive(),
  condition: z.string().trim().min(1),
  handoverDate: date,
  remarks: z.string().trim().max(500).default(''),
  ...auditFields,
});

export const checkInInventoryInputSchema = checkInInventorySchema.omit({ id: true, createdAt: true, updatedAt: true });

export const inventoryReturnSchema = inventoryReturnInputSchema.extend({
  id: z.string().trim().regex(/^RET-\d{4}-\d{4,}$/, 'Inventory return ID must use RET-YYYY-NNNN'),
  ...auditFields,
});

export const keyHandoverInputSchema = z.object({
  checkInId: optionalId,
  checkOutId: optionalId,
  residentId: id,
  propertyId: id,
  roomId: id,
  bedId: id,
  keyCode: z.string().trim().min(1, 'Key code is required').max(80),
  keyType: z.enum(['Main Door', 'Room', 'Wardrobe', 'Locker', 'Gate', 'Other']),
  direction: z.enum(KEY_DIRECTIONS),
  quantity: z.coerce.number().int().positive('Quantity must be greater than zero').default(1),
  status: z.enum(KEY_STATUSES).default('Handed Over'),
  handoverDate: date,
  handoverTime: time.default('10:00'),
  handledBy: z.string().trim().min(1, 'Handler is required').max(120).default('Property Manager'),
  notes: z.string().trim().max(500).default(''),
}).superRefine((record, context) => {
  if (!record.checkInId && !record.checkOutId) {
    context.addIssue({ code: 'custom', path: ['checkInId'], message: 'Link the key handover to a check-in or check-out' });
  }
  if (record.direction === 'Issued' && !record.checkInId) {
    context.addIssue({ code: 'custom', path: ['checkInId'], message: 'Issued keys must be linked to a check-in' });
  }
  if (record.direction === 'Returned' && !record.checkOutId) {
    context.addIssue({ code: 'custom', path: ['checkOutId'], message: 'Returned keys must be linked to a check-out' });
  }
});

export const keyHandoverSchema = keyHandoverInputSchema.extend({
  id: z.string().trim().regex(/^KEY-\d{4}-\d{4,}$/, 'Key handover ID must use KEY-YYYY-NNNN'),
  ...auditFields,
});

export const meterReadingInputSchema = z.object({
  checkInId: optionalId,
  checkOutId: optionalId,
  residentId: id,
  propertyId: id,
  roomId: id,
  bedId: id,
  meterId: id,
  meterType: z.enum(METER_TYPES),
  previousReading: reading,
  currentReading: reading,
  unitsConsumed: reading.default(0),
  unitRate: z.coerce.number().nonnegative().default(0),
  amount: money,
  readingDate: date,
  recordedBy: z.string().trim().min(1, 'Recorder is required').max(120).default('Property Manager'),
  notes: z.string().trim().max(500).default(''),
}).superRefine((record, context) => {
  if (!record.checkInId && !record.checkOutId) {
    context.addIssue({ code: 'custom', path: ['checkInId'], message: 'Link the meter reading to a check-in or check-out' });
  }
  if (record.currentReading < record.previousReading) {
    context.addIssue({ code: 'custom', path: ['currentReading'], message: 'Current reading cannot be below the previous reading' });
  }
  const consumed = record.currentReading - record.previousReading;
  if (record.unitsConsumed !== consumed) {
    context.addIssue({ code: 'custom', path: ['unitsConsumed'], message: `Units consumed must be ${consumed}` });
  }
});

export const meterReadingSchema = meterReadingInputSchema.extend({
  id: z.string().trim().regex(/^MTR-\d{4}-\d{4,}$/, 'Meter reading ID must use MTR-YYYY-NNNN'),
  ...auditFields,
});

export const checkInOutActivityInputSchema = z.object({
  checkInId: optionalId,
  checkOutId: optionalId,
  inspectionId: optionalId,
  residentId: optionalId,
  propertyId: optionalId,
  type: z.enum(['check-in-scheduled', 'checked-in', 'check-out-scheduled', 'inspected', 'checked-out', 'cancelled', 'updated', 'inventory-returned', 'keys-handed-over', 'meter-recorded']),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  details: z.record(z.string(), z.unknown()).default({}),
});

export const checkInOutActivitySchema = checkInOutActivityInputSchema.extend({
  id,
  at: timestamp,
  by: z.string().trim().min(1).max(120).default('Property Manager'),
});

export const checkInOutSettingsSchema = z.object({
  requireInspectionAtCheckIn: z.boolean().default(true),
  requireInspectionAtCheckOut: z.boolean().default(true),
  requireInventoryReturn: z.boolean().default(true),
  requireKeysReturn: z.boolean().default(true),
  requireMeterReading: z.boolean().default(true),
  checkInSequence: z.coerce.number().int().min(1).default(1),
  checkOutSequence: z.coerce.number().int().min(1).default(1),
  inspectionSequence: z.coerce.number().int().min(1).default(1),
  inventoryReturnSequence: z.coerce.number().int().min(1).default(1),
  keyHandoverSequence: z.coerce.number().int().min(1).default(1),
  meterReadingSequence: z.coerce.number().int().min(1).default(1),
});

export const checkInOutDataSchema = z.object({
  checkIns: z.array(checkInSchema),
  checkOuts: z.array(checkOutSchema),
  inspections: z.array(inspectionSchema),
  inventoryReturns: z.array(inventoryReturnSchema),
  checkInInventory: z.array(checkInInventorySchema),
  keyHandovers: z.array(keyHandoverSchema),
  meterReadings: z.array(meterReadingSchema),
  activities: z.array(checkInOutActivitySchema),
  settings: checkInOutSettingsSchema,
});

export {
  checkInInputSchema as checkInFormSchema,
  checkOutInputSchema as checkOutFormSchema,
  inspectionInputSchema as inspectionFormSchema,
};
