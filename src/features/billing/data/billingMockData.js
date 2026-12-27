import { propertyDemoData } from '@/features/properties/data/propertyDemoData';
import { residentDemoData } from '@/features/residents/data/residentDemoData';
import { roomDemoData } from '@/features/rooms/data/roomDemoData';

import { billingDataSchema } from '../schemas/billingSchemas';
import { normalizeInvoice } from '../utils/billingCalculations';

const createdAt = '2026-12-20T10:00:00.000Z';
const updatedAt = '2026-12-28T08:00:00.000Z';
const allocations = roomDemoData.allocations;
const activeResidents = residentDemoData.filter((resident) => resident.status === 'Active').slice(0, 32);
const pad = (value) => String(value).padStart(4, '0');
const isoAt = (date, hour = 10) => `${date}T${String(hour).padStart(2, '0')}:00:00.000Z`;

function monthPeriod(month, year = 2026) {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start, end: `${year}-${String(month).padStart(2, '0')}-${endDate}` };
}

function identityFor(allocation) {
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

function lineItem(invoiceId, index, type, description, amount, sourceType = 'Manual', sourceId = '') {
  return {
    id: `${invoiceId}-item-${index}`,
    invoiceId,
    type,
    description,
    quantity: 1,
    unitPrice: amount,
    amount,
    sourceType,
    sourceId,
    recurringRuleId: sourceType === 'Recurring Rule' ? sourceId : '',
    chargeCode: '',
    status: 'Active',
    createdAt,
    updatedAt,
  };
}

const rawInvoices = [];
const demoPaymentAllocations = [];

for (let index = 0; index < 50; index += 1) {
  const number = index + 1;
  const id = `INV-2026-${pad(number)}`;
  const allocation = allocations[index % activeResidents.length];
  const month = index < 32 ? 12 : 11;
  const period = monthPeriod(month);
  const isCancelled = index === 44;
  const isDraft = index === 47;
  const invoiceDate = month === 12 ? '2026-12-01' : '2026-11-01';
  const dueDate = month === 12 ? '2026-12-05' : '2026-11-05';
  const items = [
    lineItem(id, 1, 'Monthly Rent', `${month === 12 ? 'December' : 'November'} 2026 rent`, allocation.monthlyRent, 'Monthly Rent', `${allocation.id}-${month}-2026`),
  ];
  if (index === 1 || index === 4 || index === 6 || index === 9) {
    const recurringNames = ['Laundry plan', 'Housekeeping', 'Parking', 'Internet premium', 'Maintenance plan'];
    items.push(lineItem(
      id,
      items.length + 1,
      'Recurring Charge',
      recurringNames[index % recurringNames.length],
      300 + (index % 5) * 150,
      'Recurring Rule',
      `REC-2026-${pad(index + 1)}`,
    ));
  }
  if (index === 8 || index === 18 || index === 28 || index === 38) {
    const configNumber = propertyDemoData.findIndex((property) => property.id === allocation.propertyId) + 1;
    items.push(lineItem(id, items.length + 1, 'Late Fee', 'Late payment fee', 100, 'Late Fee', `LFC-2026-${pad(configNumber)}`));
  }
  const lifecycleStatus = isCancelled || isDraft ? (isCancelled ? 'Cancelled' : 'Draft') : 'Issued';
  const provisional = normalizeInvoice({
    id,
    invoiceNumber: id,
    ...identityFor(allocation),
    periodStart: period.start,
    periodEnd: period.end,
    invoiceDate,
    dueDate,
    currency: 'INR',
    lifecycleStatus,
    status: lifecycleStatus === 'Issued' ? 'Unpaid' : lifecycleStatus,
    lineItems: items,
    subtotal: 0,
    discount: index % 12 === 0 ? 250 : 0,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 0,
    paidAmount: 0,
    balance: 0,
    balanceAmount: 0,
    paymentAllocations: [],
    notes: isDraft ? 'Draft invoice awaiting review.' : isCancelled ? 'Cancelled before issue.' : 'Generated from the active resident allocation.',
    issuedAt: lifecycleStatus === 'Issued' ? isoAt(invoiceDate) : '',
    cancelledAt: isCancelled ? isoAt('2026-12-27') : '',
    cancellationReason: isCancelled ? 'Billing correction requested.' : '',
    createdAt,
    updatedAt,
  });
  const allocationAmount = lifecycleStatus !== 'Issued'
    ? 0
    : index % 4 === 0
      ? provisional.totalAmount
      : index % 4 === 1
        ? Math.round(provisional.totalAmount * 0.6)
        : index % 4 === 2
          ? 0
          : 0;
  const paymentAllocations = allocationAmount > 0 ? [{
    id: `demo-allocation-${pad(number)}`,
    invoiceId: id,
    amount: allocationAmount,
    allocatedAt: `${invoiceDate.slice(0, 8)}${String(Math.min(22, 10 + (index % 10))).padStart(2, '0')}T11:30:00.000Z`,
    status: 'Confirmed',
    adapter: 'demo-read-only',
    reference: `DEMO-ALLOC-${pad(7000 + number)}`,
    readOnly: true,
  }] : [];
  Object.freeze(paymentAllocations[0]);
  Object.freeze(paymentAllocations);
  demoPaymentAllocations.push(...paymentAllocations);
  rawInvoices.push(normalizeInvoice({ ...provisional, paymentAllocations }));
}

const invoiceDates = ['2026-11-10', '2026-12-04', '2026-12-06', '2026-12-12'];
const additionalCharges = Array.from({ length: 30 }, (_, index) => {
  const number = index + 1;
  const allocation = allocations[index % 20];
  const recurringRuleId = index < 10 ? `REC-2026-${pad(number)}` : '';
  return {
    id: `CHG-2026-${pad(number)}`,
    ...identityFor(allocation),
    name: ['Laundry', 'Maintenance', 'Electricity', 'Housekeeping', 'Parking'][index % 5],
    description: ['Monthly laundry service', 'Repair consumables', 'Metered electricity usage', 'Additional housekeeping', 'Reserved parking slot'][index % 5],
    chargeCode: `${['LAUNDRY', 'MAINT', 'POWER', 'HOUSE', 'PARK'][index % 5]}-${number}`,
    amount: 350 + (index % 5) * 200,
    chargeDate: invoiceDates[index % invoiceDates.length],
    periodStart: monthPeriod(index % 2 ? 11 : 12).start,
    periodEnd: monthPeriod(index % 2 ? 11 : 12).end,
    status: index === 28 ? 'Waived' : index === 29 ? 'Cancelled' : 'Pending',
    invoiceId: '',
    lineItemId: '',
    recurringRuleId,
    isRecurring: index < 10,
    sourceType: index < 10 ? 'Recurring Rule' : index >= 28 ? 'Check-Out' : 'Manual',
    taxable: false,
    notes: index === 28 ? 'Waived during the demo review.' : index === 29 ? 'Cancelled before billing.' : 'Ready to be added to the next invoice.',
    createdAt,
    updatedAt,
  };
});

const recurringRules = Array.from({ length: 10 }, (_, index) => {
  const allocation = allocations[index];
  return {
    id: `REC-2026-${pad(index + 1)}`,
    ...identityFor(allocation),
    name: ['Laundry plan', 'Housekeeping', 'Parking', 'Internet premium', 'Maintenance plan'][index % 5],
    description: 'Automatically bills a recurring monthly service once per resident and period.',
    chargeCode: `RECUR-${String(index + 1).padStart(2, '0')}`,
    amount: 300 + (index % 5) * 150,
    frequency: 'Monthly',
    dayOfMonth: 1 + (index % 5),
    startDate: '2026-01-01',
    endDate: '',
    active: index !== 9,
    lastGeneratedAt: index < 4 ? '2026-12-01T09:00:00.000Z' : '',
    lastGeneratedPeriod: index < 4 ? '2026-12' : '',
    taxable: false,
    notes: index === 9 ? 'Paused at the resident request.' : 'Creates one charge per active billing period.',
    createdAt,
    updatedAt,
  };
});

const lateFeeConfigs = propertyDemoData.slice(0, 5).map((property, index) => ({
  id: `LFC-2026-${pad(index + 1)}`,
  propertyId: property.id,
  name: `${property.name} late fee`,
  type: index === 4 ? 'Percentage' : 'Flat',
  value: index === 4 ? 2 : property.latePaymentFee,
  gracePeriodDays: 3,
  maxAmount: index === 4 ? 1000 : property.latePaymentFee * 3,
  frequency: 'One Time',
  active: true,
  dueDay: 5,
  notes: 'Applied once per overdue invoice after the grace period.',
  createdAt,
  updatedAt,
}));

const activities = rawInvoices.slice(0, 20).map((invoice, index) => ({
  id: `billing-activity-${pad(index + 1)}`,
  invoiceId: invoice.id,
  residentId: invoice.residentId,
  propertyId: invoice.propertyId,
  type: invoice.status === 'Draft' ? 'created' : 'issued',
  title: invoice.status === 'Draft' ? 'Invoice drafted' : 'Invoice issued',
  description: `${invoice.invoiceNumber} was prepared for ${invoice.residentName}.`,
  details: { totalAmount: invoice.totalAmount, dueDate: invoice.dueDate },
  at: invoice.issuedAt || invoice.createdAt,
  by: 'Property Manager',
}));

const parsed = billingDataSchema.parse({
  invoices: rawInvoices,
  additionalCharges,
  recurringRules,
  lateFeeConfigs,
  activities,
  settings: {
    defaultDueDay: 5,
    defaultGracePeriodDays: 3,
    defaultTaxRate: 0,
    prorationMethod: 'calendar-days',
    invoicePrefix: 'INV',
    invoiceSequence: 51,
  },
});

export const demoReadOnlyPaymentAllocations = Object.freeze([...demoPaymentAllocations.map((item) => Object.freeze({ ...item }))]);
export const demoInvoices = parsed.invoices;
export const demoAdditionalCharges = parsed.additionalCharges;
export const demoRecurringRules = parsed.recurringRules;
export const demoLateFeeConfigs = parsed.lateFeeConfigs;
export const demoBillingActivities = parsed.activities;
export const billingMockData = Object.freeze(parsed);
export const billingDemoData = billingMockData;
export default billingMockData;
