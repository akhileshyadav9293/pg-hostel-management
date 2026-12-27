import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useResidentStore } from '@/features/residents/store/residentStore';
import { useCheckInOutStore } from '@/features/check-in-out/store/checkInOutStore';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';
import { usePropertyStore } from '@/features/properties/store/propertyStore';
import { billingDemoData } from '../data/billingMockData';
import {
  additionalChargeInputSchema,
  additionalChargeSchema,
  billingActivityInputSchema,
  billingDataSchema,
  billingSettingsSchema,
  invoiceInputSchema,
  invoiceLineItemInputSchema,
  invoiceLineItemSchema,
  invoiceSchema,
  lateFeeConfigInputSchema,
  lateFeeConfigSchema,
  recurringRuleInputSchema,
  recurringRuleSchema,
} from '../schemas/billingSchemas';
import {
  calculateBalance,
  daysPastDue,
  calculateInvoiceTotals,
  calculateLateFee,
  calculateProratedRent,
  normalizeInvoice,
} from '../utils/billingCalculations';
import { canEditInvoice, checkoutEligibility, validateInvoiceLineItems } from '../utils/billingRules';
import {
  selectBillingSummary,
  selectInvoiceHistory,
  selectInvoicesForProperty,
  selectInvoicesForResident,
  selectOpenInvoices,
} from '../utils/billingSelectors';

const PERSISTED_COLLECTIONS = ['invoices', 'additionalCharges', 'recurringRules', 'lateFeeConfigs', 'activities', 'settings'];
const ACTOR = 'Property Manager';
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const ok = (data) => ({ ok: true, data });
const fail = (error, issues = []) => ({ ok: false, error, issues });

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (result.success) return { data: result.data };
  return {
    error: result.error.issues[0]?.message ?? 'Invalid data.',
    issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  };
}

function validPersistedData(persisted) {
  if (!persisted || typeof persisted !== 'object') return billingDemoData;
  const candidate = {
    ...billingDemoData,
    invoices: persisted.invoices ?? billingDemoData.invoices,
    additionalCharges: persisted.additionalCharges ?? persisted.charges ?? billingDemoData.additionalCharges,
    recurringRules: persisted.recurringRules ?? persisted.recurringCharges ?? billingDemoData.recurringRules,
    lateFeeConfigs: persisted.lateFeeConfigs ?? persisted.lateFeeConfigurations ?? billingDemoData.lateFeeConfigs,
    activities: persisted.activities ?? persisted.billingActivities ?? billingDemoData.activities,
    settings: { ...billingDemoData.settings, ...(persisted.settings ?? {}) },
  };
  const result = billingDataSchema.safeParse(candidate);
  return result.success
    ? {
      ...result.data,
      invoices: result.data.invoices.map((invoice) => normalizeInvoice(invoice)),
    }
    : billingDemoData;
}

function nextInvoiceId(state) {
  const year = new Date().getFullYear();
  const prefix = state.settings.invoicePrefix || 'INV';
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  const maximum = state.invoices.reduce((max, invoice) => {
    const match = pattern.exec(invoice.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  let sequence = Math.max(maximum + 1, state.settings.invoiceSequence);
  let id = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  while (state.invoices.some((invoice) => invoice.id === id)) {
    sequence += 1;
    id = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  }
  return { id, sequence: sequence + 1 };
}

function nextRecordId(collection, prefix) {
  const year = new Date().getFullYear();
  const maximum = collection.reduce((max, item) => {
    const match = new RegExp(`^${prefix}-${year}-(\\d+)$`).exec(item.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${year}-${String(maximum + 1).padStart(4, '0')}`;
}

function identityError(input) {
  if (!input.propertyId || !usePropertyStore.getState().getPropertyById(input.propertyId)) return 'Property not found.';
  if (!input.residentId) return null;
  const resident = useResidentStore.getState().getResidentById(input.residentId);
  if (!resident) return 'Resident not found.';
  if (input.residentName && input.residentName !== resident.fullName) return 'Resident identity does not match the resident profile.';
  const bed = useRoomManagementStore.getState().getBedById(input.bedId);
  if (input.bedId && !bed) return 'Bed not found.';
  if (bed) {
    for (const field of ['propertyId', 'buildingId', 'floorId', 'roomId']) {
      if (input[field] && input[field] !== bed[field]) return 'The selected bed does not belong to this billing hierarchy.';
    }
  }
  if (input.allocationId) {
    const allocation = useRoomManagementStore.getState().allocations.find((item) => item.id === input.allocationId);
    if (!allocation) return 'Allocation not found.';
    if (allocation.residentId !== input.residentId || (input.bedId && allocation.bedId !== input.bedId)) {
      return 'Allocation does not match the selected resident or bed.';
    }
  }
  return null;
}

function normalizeIdentity(input) {
  const resident = useResidentStore.getState().getResidentById(input.residentId);
  if (!resident) return input;
  const allocation = input.allocationId
    ? useRoomManagementStore.getState().allocations.find((item) => item.id === input.allocationId)
    : useRoomManagementStore.getState().getActiveAllocationForResident(input.residentId);
  const bed = useRoomManagementStore.getState().getBedById(allocation?.bedId ?? resident.bedId);
  return {
    ...input,
    residentName: input.residentName ?? resident.fullName,
    allocationId: input.allocationId ?? allocation?.id ?? '',
    propertyId: input.propertyId ?? allocation?.propertyId ?? resident.propertyId,
    buildingId: input.buildingId ?? allocation?.buildingId ?? resident.buildingId ?? '',
    floorId: input.floorId ?? allocation?.floorId ?? resident.floorId ?? '',
    roomId: input.roomId ?? allocation?.roomId ?? resident.roomId ?? '',
    bedId: input.bedId ?? allocation?.bedId ?? resident.bedId ?? bed?.id ?? '',
  };
}

function buildActivity(input) {
  const parsed = billingActivityInputSchema.parse(input);
  return { ...parsed, id: makeId('billing-activity'), at: now(), by: ACTOR };
}

function billingPeriod(input = {}) {
  const month = input.month ?? input.period ?? today().slice(0, 7);
  if (input.periodStart && input.periodEnd) {
    return { periodStart: input.periodStart, periodEnd: input.periodEnd };
  }

  const [year, monthNumber] = month.split('-').map(Number);
  return {
    periodStart: `${month}-01`,
    periodEnd: `${month}-${new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()}`,
  };
}

function latestCompletedCheckout(residentId) {
  return useCheckInOutStore.getState().checkOuts
    .filter((item) => item.residentId === residentId && item.status === 'Completed' && item.checkOutDate)
    .sort((a, b) => b.checkOutDate.localeCompare(a.checkOutDate))[0] ?? null;
}

function invoiceForAllocationExists(invoices, allocation, periodStart) {
  return invoices.some((invoice) => (
    invoice.residentId === allocation.residentId
    && invoice.allocationId === allocation.id
    && invoice.periodStart.slice(0, 7) === periodStart.slice(0, 7)
    && invoice.lineItems.some((item) => (
      ['Monthly Rent', 'Prorated Rent'].includes(item.type)
      && item.status !== 'Cancelled'
    ))
    && !['Cancelled', 'Voided'].includes(invoice.status)
  ));
}

function createStoreActions(set, get) {
  const replace = (collection, id, record) => {
    set({ [collection]: get()[collection].map((item) => (item.id === id ? record : item)) });
  };
  const commitInvoice = (invoice, extra = {}) => {
    const normalized = normalizeInvoice(invoice);
    set({
      ...extra,
      invoices: get().invoices.map((item) => (item.id === normalized.id ? normalized : item)),
    });
    return normalized;
  };
  const log = (entry) => set({ activities: [buildActivity(entry), ...get().activities] });
  const invoiceItems = (invoice) => invoice?.lineItems ?? [];

  return {
    ...billingDemoData,

    addInvoice(input) {
      const next = nextInvoiceId(get());
      const enriched = normalizeIdentity(input);
      const identity = identityError(enriched);
      if (identity) return fail(identity);
      const timestamp = now();
      const rawItems = input.lineItems?.length ? input.lineItems : [{
        id: `${next.id}-item-1`,
        invoiceId: next.id,
        type: 'Monthly Rent',
        description: 'Monthly rent',
        quantity: 1,
        unitPrice: input.monthlyRent ?? 0,
        amount: input.monthlyRent ?? 0,
        sourceType: 'Monthly Rent',
        sourceId: `${input.allocationId ?? enriched.allocationId}-${input.periodStart?.slice(0, 7)}`,
        recurringRuleId: '',
        chargeCode: '',
        status: 'Active',
        createdAt: timestamp,
        updatedAt: timestamp,
      }];
      const items = rawItems.map((item, index) => invoiceLineItemSchema.parse({
        ...item,
        id: item.id || `${next.id}-item-${index + 1}`,
        invoiceId: next.id,
        createdAt: item.createdAt ?? timestamp,
        updatedAt: timestamp,
      }));
      const duplicate = validateInvoiceLineItems(items);
      if (duplicate) return fail(duplicate);
      if (
        items.some((item) => ['Monthly Rent', 'Prorated Rent'].includes(item.type))
        && enriched.allocationId
        && get().invoices.some((invoice) => (
          invoice.residentId === enriched.residentId
          && invoice.allocationId === enriched.allocationId
          && invoice.periodStart === input.periodStart
          && !['Cancelled', 'Voided'].includes(invoice.status)
          && invoice.lineItems.some((item) => ['Monthly Rent', 'Prorated Rent'].includes(item.type))
        ))
      ) {
        return fail('A rent invoice already exists for this resident and billing period.');
      }
      const candidate = normalizeInvoice({
        invoiceNumber: next.id,
        lifecycleStatus: 'Draft',
        status: 'Draft',
        currency: 'INR',
        ...input,
        ...enriched,
        id: next.id,
        invoiceNumber: input.invoiceNumber?.trim() || next.id,
        lineItems: items,
        paymentAllocations: [],
        paidAmount: 0,
        issuedAt: '',
        cancelledAt: '',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const parsed = parse(invoiceInputSchema, candidate);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const invoice = invoiceSchema.parse({ ...candidate, ...parsed.data });
      set({
        invoices: [invoice, ...get().invoices],
        settings: { ...get().settings, invoiceSequence: next.sequence },
      });
      log({
        invoiceId: invoice.id,
        residentId: invoice.residentId,
        propertyId: invoice.propertyId,
        type: 'created',
        title: 'Invoice drafted',
        description: `${invoice.invoiceNumber} was created as a draft.`,
        details: { totalAmount: invoice.totalAmount },
      });
      return ok(invoice);
    },
    createInvoice(input) { return get().addInvoice(input); },
    generateInvoice(input) { return get().addInvoice(input); },
    calculateInvoiceTotals(input, options = {}) {
      const lineItems = Array.isArray(input) ? input : input?.lineItems ?? [];
      const calculationOptions = Array.isArray(input) ? options : { ...input, ...options };
      return calculateInvoiceTotals(lineItems, calculationOptions);
    },
    calculateInvoiceBalance(input) {
      const invoice = typeof input === 'string' ? get().getInvoiceById(input) : input;
      if (!invoice) return 0;
      return calculateBalance(invoice.totalAmount, invoice.paymentAllocations);
    },

    previewMonthlyRent(input = {}) {
      const { periodStart, periodEnd } = billingPeriod(input);
      const prorationMethod = input.prorationMethod ?? input.prorationType ?? get().settings.prorationMethod;
      const allocations = useRoomManagementStore.getState().allocations.filter((allocation) => (
        allocation.status === 'Active'
        && (!input.propertyId || allocation.propertyId === input.propertyId)
        && (!input.residentId || allocation.residentId === input.residentId)
      ));
      return ok(allocations.flatMap((allocation) => {
        const checkout = latestCompletedCheckout(allocation.residentId);
        const stayStart = [allocation.allocationDate ?? allocation.startDate, periodStart].sort().at(-1);
        const occupancyEnd = checkout?.checkOutDate
          ? [allocation.endDate || periodEnd, checkout.checkOutDate].filter(Boolean).sort()[0]
          : allocation.endDate || periodEnd;
        const stayEnd = [occupancyEnd, periodEnd].sort()[0];
        if (!stayStart || !stayEnd || stayEnd < stayStart || stayStart > stayEnd
          || (checkout?.checkOutDate && checkout.checkOutDate < periodStart)) return [];
        const completePeriod = stayStart <= periodStart && stayEnd >= periodEnd;
        const prorationBasis = input.prorationBasis === 'Full Month'
          || input.prorationMethod === 'Full Month'
          || (prorationMethod === 'full-month' && completePeriod)
          ? 'Full Month'
          : prorationMethod === 'fixed-30'
            ? 'Fixed 30'
            : 'Calendar Days';
        const amount = prorationBasis === 'Full Month'
          ? Number(allocation.monthlyRent) || 0
          : calculateProratedRent(
            allocation.monthlyRent,
            stayStart,
            stayEnd,
            periodStart,
            periodEnd,
            prorationBasis === 'Fixed 30' ? 'fixed-30' : 'calendar-days',
          );
        const duplicate = invoiceForAllocationExists(get().invoices, allocation, periodStart);
        return [{
          ...normalizeIdentity({
            residentId: allocation.residentId,
            allocationId: allocation.id,
            propertyId: allocation.propertyId,
            buildingId: allocation.buildingId,
            floorId: allocation.floorId,
            roomId: allocation.roomId,
            bedId: allocation.bedId,
          }),
          monthlyRent: Number(allocation.monthlyRent) || 0,
          amount,
          prorationBasis,
          fullMonth: completePeriod,
          billableDays: prorationBasis === 'Full Month'
            ? new Date(Date.UTC(...periodEnd.split('-').map((part, index) => index === 1 ? Number(part) - 1 : Number(part)))).getUTCDate()
            : calculateProratedRent(1, stayStart, stayEnd, periodStart, periodEnd, 'fixed-30') > 0
              ? (() => {
                const end = Date.parse(`${stayEnd}T00:00:00Z`);
                const start = Date.parse(`${stayStart}T00:00:00Z`);
                return Math.floor((end - start) / 86400000) + 1;
              })()
              : 0,
          periodStart,
          periodEnd,
          stayStart,
          stayEnd,
          checkoutDate: checkout?.checkOutDate ?? '',
          duplicate,
          sourceId: `${allocation.id}-${periodStart.slice(0, 7)}`,
        }];
      }));
    },
    generateMonthlyRent(input = {}) {
      const preview = get().previewMonthlyRent(input);
      if (!preview.ok) return preview;
      const generated = [];
      const skipped = [];
      for (const entry of preview.data) {
        if (input.residentIds?.length && !input.residentIds.includes(entry.residentId)) {
          skipped.push({ ...entry, reason: 'Resident was not selected for generation.' });
          continue;
        }
        if (entry.duplicate) {
          skipped.push({ ...entry, reason: 'Monthly rent already exists for this billing period.' });
          continue;
        }
        const dueDay = String(input.dueDay ?? get().settings.defaultDueDay).padStart(2, '0');
        const timestamp = now();
        const created = get().addInvoice({
          ...entry,
          invoiceDate: input.invoiceDate ?? entry.periodStart,
          dueDate: input.dueDate ?? `${entry.periodStart.slice(0, 7)}-${dueDay}`,
          notes: entry.prorationBasis === 'Full Month'
            ? 'Full-month rent.'
            : `Rent prorated using ${entry.prorationBasis.toLowerCase()}.`,
          lineItems: [{
            type: entry.prorationBasis === 'Full Month' ? 'Monthly Rent' : 'Prorated Rent',
            description: entry.prorationBasis === 'Full Month' ? 'Monthly rent' : `Prorated rent (${entry.billableDays} days)`,
            quantity: 1,
            unitPrice: entry.amount,
            amount: entry.amount,
            sourceType: entry.prorationBasis === 'Full Month' ? 'Monthly Rent' : 'Proration',
            sourceId: entry.sourceId,
            recurringRuleId: '',
            chargeCode: '',
            status: 'Active',
          }],
          monthlyRent: entry.monthlyRent,
          createdAt: timestamp,
        });
        if (created.ok) generated.push(created.data);
        else skipped.push({ ...entry, reason: created.error });
      }
      return ok({ generated, skipped, preview: preview.data });
    },

    updateInvoice(id, input) {
      const existing = get().getInvoiceById(id);
      if (!existing) return fail('Invoice not found.');
      if (!canEditInvoice(existing)) return fail('Only draft invoices can be edited.');
      const duplicate = validateInvoiceLineItems(input.lineItems ?? existing.lineItems);
      if (duplicate) return fail(duplicate);
      const nextAllocationId = input.allocationId ?? existing.allocationId;
      if (
        (input.lineItems ?? existing.lineItems).some((item) => ['Monthly Rent', 'Prorated Rent'].includes(item.type))
        && get().invoices.some((invoice) => (
          invoice.id !== id
          && invoice.residentId === (input.residentId ?? existing.residentId)
          && invoice.allocationId === nextAllocationId
          && invoice.periodStart === (input.periodStart ?? existing.periodStart)
          && !['Cancelled', 'Voided'].includes(invoice.status)
          && invoice.lineItems.some((item) => ['Monthly Rent', 'Prorated Rent'].includes(item.type))
        ))
      ) {
        return fail('A rent invoice already exists for this resident and billing period.');
      }
      const candidate = normalizeInvoice({
        ...existing,
        ...input,
        id,
        lifecycleStatus: 'Draft',
        status: 'Draft',
        paymentAllocations: existing.paymentAllocations,
        createdAt: existing.createdAt,
        updatedAt: now(),
      });
      const parsed = parse(invoiceSchema, candidate);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      replace('invoices', id, parsed.data);
      log({ invoiceId: id, residentId: parsed.data.residentId, propertyId: parsed.data.propertyId, type: 'updated', title: 'Invoice updated', description: `${id} was updated.` });
      return ok(parsed.data);
    },
    deleteInvoice(id) {
      const invoice = get().getInvoiceById(id);
      if (!invoice) return fail('Invoice not found.');
      if (!canEditInvoice(invoice)) return fail('Only draft invoices can be deleted.');
      set({ invoices: get().invoices.filter((item) => item.id !== id) });
      return ok(id);
    },
    issueInvoice(id) {
      const invoice = get().getInvoiceById(id);
      if (!invoice) return fail('Invoice not found.');
      if (!canEditInvoice(invoice)) return fail('Only a draft invoice can be issued.');
      const duplicate = validateInvoiceLineItems(invoice.lineItems);
      if (duplicate) return fail(duplicate);
      const issued = invoiceSchema.parse(normalizeInvoice({
        ...invoice,
        lifecycleStatus: 'Issued',
        status: 'Unpaid',
        issuedAt: now(),
        updatedAt: now(),
      }));
      replace('invoices', id, issued);
      log({ invoiceId: id, residentId: invoice.residentId, propertyId: invoice.propertyId, type: 'issued', title: 'Invoice issued', description: `${id} was issued for ${invoice.residentName}.` });
      return ok(issued);
    },
    markInvoiceIssued(id) { return get().issueInvoice(id); },
    cancelInvoice(id, reason = '') {
      const invoice = get().getInvoiceById(id);
      if (!invoice) return fail('Invoice not found.');
      if (invoice.status === 'Cancelled' || invoice.status === 'Voided') return fail('Invoice is already cancelled.');
      if (invoice.paidAmount > 0) return fail('Invoices with demo allocation history cannot be cancelled. Create an adjustment instead.');
      const cancelled = invoiceSchema.parse(normalizeInvoice({
        ...invoice,
        lifecycleStatus: 'Cancelled',
        status: 'Cancelled',
        cancelledAt: now(),
        cancellationReason: reason || invoice.cancellationReason,
        updatedAt: now(),
      }));
      replace('invoices', id, cancelled);
      const additionalCharges = get().additionalCharges.map((charge) => charge.invoiceId === id
        ? { ...charge, status: 'Pending', invoiceId: '', lineItemId: '', updatedAt: now() }
        : charge);
      set({ additionalCharges });
      log({ invoiceId: id, residentId: invoice.residentId, propertyId: invoice.propertyId, type: 'cancelled', title: 'Invoice cancelled', description: reason || `${id} was cancelled.` });
      return ok(cancelled);
    },

    addInvoiceItem(invoiceId, input) {
      const invoice = get().getInvoiceById(invoiceId);
      if (!invoice) return fail('Invoice not found.');
      if (!canEditInvoice(invoice)) return fail('Line items can only be changed on draft invoices.');
      const parsed = parse(invoiceLineItemInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const timestamp = now();
      const item = invoiceLineItemSchema.parse({
        ...parsed.data,
        amount: parsed.data.amount ?? parsed.data.unitPrice * parsed.data.quantity,
        id: input.id ?? makeId(`${invoiceId}-item`),
        invoiceId,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const lineItems = [...invoice.lineItems, item];
      const duplicate = validateInvoiceLineItems(lineItems);
      if (duplicate) return fail(duplicate);
      return ok(commitInvoice({ ...invoice, lineItems, updatedAt: timestamp }).lineItems.at(-1));
    },
    updateInvoiceItem(invoiceId, itemId, input) {
      const invoice = get().getInvoiceById(invoiceId);
      if (!invoice) return fail('Invoice not found.');
      if (!canEditInvoice(invoice)) return fail('Line items can only be changed on draft invoices.');
      const existing = invoice.lineItems.find((item) => item.id === itemId);
      if (!existing) return fail('Invoice line item not found.');
      const parsed = parse(invoiceLineItemSchema, { ...existing, ...input, id: itemId, invoiceId, updatedAt: now() });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const lineItems = invoice.lineItems.map((item) => item.id === itemId ? parsed.data : item);
      const duplicate = validateInvoiceLineItems(lineItems);
      if (duplicate) return fail(duplicate);
      return ok(commitInvoice({ ...invoice, lineItems, updatedAt: now() }).lineItems.find((item) => item.id === itemId));
    },
    removeInvoiceItem(invoiceId, itemId) {
      const invoice = get().getInvoiceById(invoiceId);
      if (!invoice) return fail('Invoice not found.');
      if (!canEditInvoice(invoice)) return fail('Line items can only be changed on draft invoices.');
      const lineItems = invoice.lineItems.filter((item) => item.id !== itemId);
      if (!lineItems.length) return fail('An invoice requires at least one line item.');
      if (lineItems.length === invoice.lineItems.length) return fail('Invoice line item not found.');
      commitInvoice({ ...invoice, lineItems, updatedAt: now() });
      return ok(itemId);
    },

    addAdditionalCharge(input) {
      const parsedInput = parse(additionalChargeInputSchema, normalizeIdentity(input));
      if (parsedInput.error) return fail(parsedInput.error, parsedInput.issues);
      const identity = identityError(parsedInput.data);
      if (identity) return fail(identity);
      if (get().additionalCharges.some((charge) => charge.chargeCode === parsedInput.data.chargeCode && charge.status !== 'Cancelled')) {
        return fail('Charge code already exists.');
      }
      const timestamp = now();
      const record = additionalChargeSchema.parse({ ...parsedInput.data, id: nextRecordId(get().additionalCharges, 'CHG'), createdAt: timestamp, updatedAt: timestamp });
      set({ additionalCharges: [record, ...get().additionalCharges] });
      log({ additionalChargeId: record.id, residentId: record.residentId, propertyId: record.propertyId, type: 'charge-added', title: 'Additional charge added', description: `${record.name} was added for ${record.residentName}.` });
      return ok(record);
    },
    addCharge(input) { return get().addAdditionalCharge(input); },
    updateAdditionalCharge(id, input) {
      const existing = get().getAdditionalChargeById(id);
      if (!existing) return fail('Additional charge not found.');
      if (existing.status === 'Billed') return fail('Billed charges cannot be edited. Cancel the draft invoice first.');
      const parsed = parse(additionalChargeInputSchema, { ...existing, ...input });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const updated = additionalChargeSchema.parse({ ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now() });
      replace('additionalCharges', id, updated);
      return ok(updated);
    },
    updateCharge(id, input) { return get().updateAdditionalCharge(id, input); },
    billAdditionalCharge(chargeId, invoiceId) {
      const charge = get().getAdditionalChargeById(chargeId);
      const invoice = get().getInvoiceById(invoiceId);
      if (!charge) return fail('Additional charge not found.');
      if (!invoice) return fail('Invoice not found.');
      if (charge.status !== 'Pending') return fail('Only a pending charge can be billed.');
      if (charge.residentId !== invoice.residentId) return fail('Charge resident does not match the invoice resident.');
      const added = get().addInvoiceItem(invoiceId, {
        type: charge.isRecurring ? 'Recurring Charge' : 'Additional Charge',
        description: charge.name,
        quantity: 1,
        unitPrice: charge.amount,
        amount: charge.amount,
        sourceType: charge.sourceType,
        sourceId: charge.id,
        recurringRuleId: charge.recurringRuleId,
        chargeCode: charge.chargeCode,
      });
      if (!added.ok) return added;
      const billed = { ...charge, status: 'Billed', invoiceId, lineItemId: added.data.id, updatedAt: now() };
      replace('additionalCharges', chargeId, billed);
      log({ additionalChargeId: chargeId, invoiceId, type: 'charge-billed', title: 'Additional charge billed', description: `${charge.name} was added to ${invoiceId}.` });
      return ok(billed);
    },
    applyAdditionalCharge(chargeId, invoiceId) { return get().billAdditionalCharge(chargeId, invoiceId); },
    waiveAdditionalCharge(id, reason = '') {
      const charge = get().getAdditionalChargeById(id);
      if (!charge) return fail('Additional charge not found.');
      if (charge.status !== 'Pending') return fail('Only a pending charge can be waived.');
      const waived = { ...charge, status: 'Waived', notes: `${charge.notes}${reason ? ` ${reason}` : ''}`.trim(), updatedAt: now() };
      replace('additionalCharges', id, waived);
      return ok(waived);
    },
    cancelAdditionalCharge(id) {
      const charge = get().getAdditionalChargeById(id);
      if (!charge) return fail('Additional charge not found.');
      if (charge.status === 'Billed') return fail('Billed charges must be removed through their draft invoice.');
      const cancelled = { ...charge, status: 'Cancelled', updatedAt: now() };
      replace('additionalCharges', id, cancelled);
      return ok(cancelled);
    },
    deleteAdditionalCharge(id) {
      const charge = get().getAdditionalChargeById(id);
      if (!charge) return fail('Additional charge not found.');
      if (charge.status !== 'Pending') return fail('Only pending draft charges can be deleted.');
      set({ additionalCharges: get().additionalCharges.filter((item) => item.id !== id) });
      return ok(id);
    },
    deleteDraftCharge(id) { return get().deleteAdditionalCharge(id); },

    addRecurringRule(input) {
      const parsed = parse(recurringRuleInputSchema, normalizeIdentity(input));
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const identity = identityError(parsed.data);
      if (identity) return fail(identity);
      if (get().recurringRules.some((rule) => rule.residentId === parsed.data.residentId && rule.chargeCode === parsed.data.chargeCode)) {
        return fail('This resident already has a recurring rule with the same charge code.');
      }
      const timestamp = now();
      const rule = recurringRuleSchema.parse({ ...parsed.data, id: nextRecordId(get().recurringRules, 'RCH'), createdAt: timestamp, updatedAt: timestamp });
      set({ recurringRules: [rule, ...get().recurringRules] });
      log({ recurringRuleId: rule.id, residentId: rule.residentId, propertyId: rule.propertyId, type: 'rule-created', title: 'Recurring rule created', description: `${rule.name} was scheduled for ${rule.residentName}.` });
      return ok(rule);
    },
    createRecurringCharge(input) { return get().addRecurringRule(input); },
    addRecurringCharge(input) { return get().addRecurringRule(input); },
    updateRecurringRule(id, input) {
      const existing = get().getRecurringRuleById(id);
      if (!existing) return fail('Recurring rule not found.');
      const parsed = parse(recurringRuleInputSchema, { ...existing, ...input });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const updated = recurringRuleSchema.parse({ ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now() });
      replace('recurringRules', id, updated);
      log({ recurringRuleId: id, type: 'rule-updated', title: 'Recurring rule updated', description: `${id} was updated.` });
      return ok(updated);
    },
    updateRecurringCharge(id, input) { return get().updateRecurringRule(id, input); },
    setRecurringRuleActive(id, active) {
      return get().updateRecurringRule(id, { active: Boolean(active) });
    },
    generateRecurringCharges(period = today().slice(0, 7)) {
      const eligible = get().recurringRules.filter((rule) => (
        rule.active && period >= rule.startDate.slice(0, 7) && (!rule.endDate || period <= rule.endDate.slice(0, 7))
      ));
      const generated = [];
      for (const rule of eligible) {
        const exists = get().additionalCharges.some((charge) => (
          charge.recurringRuleId === rule.id && charge.periodStart.startsWith(period)
        ));
        if (exists) continue;
        const charge = get().addAdditionalCharge({
          ...rule,
          id: undefined,
          name: rule.name,
          description: rule.description,
          amount: rule.amount,
          chargeDate: `${period}-${String(rule.dayOfMonth).padStart(2, '0')}`,
          periodStart: `${period}-01`,
          periodEnd: `${period}-${new Date(Date.UTC(Number(period.slice(0, 4)), Number(period.slice(5, 7)), 0)).getUTCDate()}`,
          status: 'Pending',
          invoiceId: '',
          lineItemId: '',
          recurringRuleId: rule.id,
          isRecurring: true,
          sourceType: 'Recurring Rule',
          createdAt: undefined,
          updatedAt: undefined,
        });
        if (charge.ok) {
          generated.push(charge.data);
          replace('recurringRules', rule.id, { ...rule, lastGeneratedAt: now(), lastGeneratedPeriod: period, updatedAt: now() });
        }
      }
      return ok(generated);
    },
    processRecurringCharges(period) { return get().generateRecurringCharges(period); },
    generateRecurringChargePreview(periodOrInput = today().slice(0, 7), invoiceOptions = {}) {
      const input = typeof periodOrInput === 'string' ? { ...invoiceOptions, month: periodOrInput } : periodOrInput;
      const { periodStart, periodEnd } = billingPeriod(input);
      const checkoutByResident = new Map();
      return ok(get().recurringRules.filter((rule) => (
        rule.active
        && periodStart.slice(0, 7) >= rule.startDate.slice(0, 7)
        && (!rule.endDate || periodStart.slice(0, 7) <= rule.endDate.slice(0, 7))
        && (!input.propertyId || rule.propertyId === input.propertyId)
        && (!input.residentId || rule.residentId === input.residentId)
      )).flatMap((rule) => {
        if (!checkoutByResident.has(rule.residentId)) {
          checkoutByResident.set(rule.residentId, latestCompletedCheckout(rule.residentId));
        }
        const checkout = checkoutByResident.get(rule.residentId);
        if (checkout?.checkOutDate && checkout.checkOutDate < periodStart) return [];
        const existingCharge = get().additionalCharges.some((charge) => (
          charge.recurringRuleId === rule.id
          && charge.periodStart.startsWith(periodStart.slice(0, 7))
          && !['Cancelled', 'Waived'].includes(charge.status)
        ));
        return [{
          recurringRuleId: rule.id,
          ...normalizeIdentity(rule),
          name: rule.name,
          description: rule.description,
          chargeCode: rule.chargeCode,
          amount: rule.amount,
          chargeDate: `${periodStart.slice(0, 7)}-${String(rule.dayOfMonth).padStart(2, '0')}`,
          periodStart,
          periodEnd,
          isRecurring: true,
          sourceType: 'Recurring Rule',
          duplicate: existingCharge,
          checkoutDate: checkout?.checkOutDate ?? '',
        }];
      }));
    },
    applyRecurringCharges(periodOrInput = today().slice(0, 7), options = {}) {
      const input = typeof periodOrInput === 'string' ? { ...options, month: periodOrInput } : periodOrInput;
      const preview = get().generateRecurringChargePreview(input);
      if (!preview.ok) return preview;
      const created = [];
      const billed = [];
      const skipped = [];
      for (const entry of preview.data) {
        if (entry.duplicate) {
          skipped.push({ ...entry, reason: 'Recurring charge already exists for this billing period.' });
          continue;
        }
        const added = get().addAdditionalCharge(entry);
        if (!added.ok) {
          skipped.push({ ...entry, reason: added.error });
          continue;
        }
        created.push(added.data);
        const invoiceId = typeof input.invoiceId === 'function'
          ? input.invoiceId(entry)
          : input.invoiceId;
        if (invoiceId) {
          const application = get().billAdditionalCharge(added.data.id, invoiceId);
          (application.ok ? billed : skipped).push(application.ok ? application.data : { ...entry, reason: application.error });
        }
        const rule = get().getRecurringRuleById(entry.recurringRuleId);
        if (rule) replace('recurringRules', rule.id, {
          ...rule,
          lastGeneratedAt: now(),
          lastGeneratedPeriod: entry.periodStart.slice(0, 7),
          updatedAt: now(),
        });
      }
      return ok({ created, billed, skipped, preview: preview.data });
    },

    addLateFeeConfig(input) {
      const parsed = parse(lateFeeConfigInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      if (get().lateFeeConfigs.some((config) => config.propertyId === parsed.data.propertyId && config.active)) {
        return fail('An active late fee configuration already exists for this property.');
      }
      const timestamp = now();
      const config = lateFeeConfigSchema.parse({ ...parsed.data, id: nextRecordId(get().lateFeeConfigs, 'LTF'), createdAt: timestamp, updatedAt: timestamp });
      set({ lateFeeConfigs: [config, ...get().lateFeeConfigs] });
      return ok(config);
    },
    createLateFeeConfiguration(input) { return get().addLateFeeConfig(input); },
    updateLateFeeConfig(id, input) {
      const existing = get().getLateFeeConfigById(id);
      if (!existing) return fail('Late fee configuration not found.');
      const parsed = parse(lateFeeConfigInputSchema, { ...existing, ...input });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const duplicateActive = parsed.data.active && get().lateFeeConfigs.some((config) => (
        config.id !== id && config.propertyId === parsed.data.propertyId && config.active
      ));
      if (duplicateActive) return fail('Another active late fee configuration exists for this property.');
      const config = lateFeeConfigSchema.parse({ ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now() });
      replace('lateFeeConfigs', id, config);
      return ok(config);
    },
    updateLateFeeConfiguration(id, input) { return get().updateLateFeeConfig(id, input); },
    deleteLateFeeConfig(id) {
      if (!get().getLateFeeConfigById(id)) return fail('Late fee configuration not found.');
      set({ lateFeeConfigs: get().lateFeeConfigs.filter((item) => item.id !== id) });
      return ok(id);
    },
    applyLateFee(invoiceId, configId, referenceDate = today()) {
      const invoice = get().getInvoiceById(invoiceId);
      if (!invoice) return fail('Invoice not found.');
      if (['Draft', 'Cancelled', 'Voided'].includes(invoice.status)) return fail('Late fees can only be applied to issued invoices.');
      const config = configId ? get().getLateFeeConfigById(configId) : get().getLateFeeConfigForProperty(invoice.propertyId);
      if (!config?.active) return fail('No active late fee configuration found.');
      const amount = calculateLateFee(invoice, config, referenceDate);
      if (amount <= 0) return fail('The invoice is not eligible for a late fee.');
      if (invoice.lineItems.some((item) => item.type === 'Late Fee' && item.status !== 'Cancelled')) {
        return fail('A late fee has already been applied to this invoice.');
      }
      const timestamp = now();
      const lineItem = invoiceLineItemSchema.parse({
        id: makeId(`${invoiceId}-late-fee`),
        invoiceId,
        type: 'Late Fee',
        description: config.name,
        quantity: 1,
        unitPrice: amount,
        amount,
        sourceType: 'Late Fee',
        sourceId: config.id,
        recurringRuleId: '',
        chargeCode: '',
        status: 'Active',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const updated = invoiceSchema.parse(normalizeInvoice({
        ...invoice,
        lineItems: [...invoice.lineItems, lineItem],
        updatedAt: timestamp,
      }, referenceDate));
      replace('invoices', invoiceId, updated);
      log({
        invoiceId,
        residentId: invoice.residentId,
        propertyId: invoice.propertyId,
        type: 'late-fee-added',
        title: 'Late fee applied',
        description: `${amount} was added to ${invoiceId}.`,
        details: { configId: config.id, referenceDate },
      });
      return ok(lineItem);
    },
    applyLateFeeToInvoice(invoiceId, configId, referenceDate) { return get().applyLateFee(invoiceId, configId, referenceDate); },

    addActivity(input) {
      const parsed = parse(billingActivityInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const entry = buildActivity(parsed.data);
      set({ activities: [entry, ...get().activities] });
      return ok(entry);
    },
    logBillingActivity(input) { return get().addActivity(input); },
    updateSettings(input) {
      const parsed = parse(billingSettingsSchema, { ...get().settings, ...input });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      set({ settings: parsed.data });
      return ok(parsed.data);
    },

    getInvoiceById(id) { return get().invoices.find((item) => item.id === id) ?? null; },
    getInvoicesForResident(residentId) { return selectInvoicesForResident(get(), residentId); },
    getInvoicesForProperty(propertyId) { return selectInvoicesForProperty(get(), propertyId); },
    getOpenInvoices(filters = {}) {
      const invoices = selectOpenInvoices(get());
      return invoices.filter((item) => (!filters.residentId || item.residentId === filters.residentId)
        && (!filters.propertyId || item.propertyId === filters.propertyId));
    },
    getInvoiceHistory(residentId) { return selectInvoiceHistory(get(), residentId); },
    getInvoiceItems(invoiceId) { return invoiceItems(get().getInvoiceById(invoiceId)); },
    getInvoiceBalance(invoiceId) {
      const invoice = get().getInvoiceById(invoiceId);
      return invoice ? calculateBalance(invoice.totalAmount, invoice.paymentAllocations) : 0;
    },
    getDraftInvoices() { return get().invoices.filter((invoice) => invoice.status === 'Draft'); },
    getOverdueInvoices() { return get().invoices.filter((invoice) => invoice.status === 'Overdue'); },
    getAdditionalChargeById(id) { return get().additionalCharges.find((item) => item.id === id) ?? null; },
    getAdditionalChargesForResident(residentId) { return get().additionalCharges.filter((item) => item.residentId === residentId); },
    getRecurringRuleById(id) { return get().recurringRules.find((item) => item.id === id) ?? null; },
    getRecurringRulesForResident(residentId) { return get().recurringRules.filter((item) => item.residentId === residentId); },
    deleteRecurringRule(id) {
      const rule = get().getRecurringRuleById(id);
      if (!rule) return fail('Recurring rule not found.');
      if (get().additionalCharges.some((charge) => charge.recurringRuleId === id && !['Cancelled', 'Waived'].includes(charge.status))) {
        return fail('Deactivate the rule and remove pending or billed charges before deleting it.');
      }
      set({ recurringRules: get().recurringRules.filter((item) => item.id !== id) });
      return ok(id);
    },
    getLateFeeConfigById(id) { return get().lateFeeConfigs.find((item) => item.id === id) ?? null; },
    getLateFeeConfigForProperty(propertyId) { return get().lateFeeConfigs.find((item) => item.propertyId === propertyId && item.active) ?? null; },
    getOutstandingBalance(residentId) {
      return get().getOpenInvoices({ residentId }).reduce((sum, invoice) => sum + calculateBalance(invoice.totalAmount, invoice.paymentAllocations), 0);
    },
      getResidentBalance(residentId) { return get().getOutstandingBalance(residentId); },
      getResidentOutstandingBalance(residentId) { return get().getOutstandingBalance(residentId); },
    getCheckoutEligibility(residentId) { return checkoutEligibility(get().invoices, residentId, today()); },
    isCheckoutEligible(residentId) { return get().getCheckoutEligibility(residentId).eligible; },
    canCheckoutResident(residentId) { return get().getCheckoutEligibility(residentId); },
    getBillingSummary(filters = {}) { return selectBillingSummary(get(), filters); },
    getResidentBillingSummary(residentId) { return get().getBillingSummary({ residentId }); },
    getPropertyBillingSummary(propertyId) { return get().getBillingSummary({ propertyId }); },
    getOutstandingDues(input = {}) {
      const filters = typeof input === 'string' ? { residentId: input } : input;
      const invoices = get().getOpenInvoices(filters);
      const byResident = new Map();
      for (const invoice of invoices) {
        const resident = useResidentStore.getState().getResidentById(invoice.residentId);
        const property = usePropertyStore.getState().getPropertyById(invoice.propertyId);
        const room = useRoomManagementStore.getState().getRoomById(invoice.roomId);
        const bed = useRoomManagementStore.getState().getBedById(invoice.bedId);
        const current = byResident.get(invoice.residentId) ?? {
          residentId: invoice.residentId,
          residentName: invoice.residentName,
          residentCode: resident?.residentId ?? invoice.residentId,
          mobile: resident?.mobile ?? '',
          propertyId: invoice.propertyId,
          propertyName: property?.name ?? 'Unknown property',
          roomNumber: room?.number ?? '',
          bedNumber: bed?.number ?? '',
          totalBilled: 0,
          totalPaid: 0,
          outstanding: 0,
          oldestDueDate: invoice.dueDate,
          overdueDays: 0,
          invoiceCount: 0,
          invoices: [],
          lastPaymentDate: '',
        };
        current.totalBilled += invoice.totalAmount;
        current.totalPaid += invoice.paidAmount;
        current.outstanding += calculateBalance(invoice.totalAmount, invoice.paymentAllocations);
        current.oldestDueDate = [current.oldestDueDate, invoice.dueDate].sort()[0];
        current.overdueDays = Math.max(current.overdueDays, daysPastDue(invoice.dueDate));
        current.invoiceCount += 1;
        current.invoices.push(invoice);
        current.lastPaymentDate = invoice.paymentAllocations
          .map((item) => item.allocatedAt.slice(0, 10))
          .sort()
          .at(-1) || current.lastPaymentDate;
        byResident.set(invoice.residentId, current);
      }
      return [...byResident.values()].filter((row) => row.outstanding > 0);
    },
    getResidentBillingHistory(residentId) {
      const invoices = get().getInvoiceHistory(residentId);
      const invoiceIds = new Set(invoices.map((invoice) => invoice.id));
      return {
        invoices,
        additionalCharges: get().additionalCharges.filter((charge) => charge.residentId === residentId),
        recurringRules: get().recurringRules.filter((rule) => rule.residentId === residentId),
        activities: get().activities.filter((activity) => (
          activity.residentId === residentId || invoiceIds.has(activity.invoiceId)
        )),
        summary: get().getResidentBillingSummary(residentId),
      };
    },
    refresh(referenceDate = today()) {
      set({ invoices: get().invoices.map((invoice) => normalizeInvoice(invoice, referenceDate)) });
      return ok(get().invoices);
    },
    resetBillingData() {
      set(billingDemoData);
      return ok(billingDemoData);
    },
  };
}

export const useBillingStore = create(
  persist(createStoreActions, {
    name: 'pg-hostel:billing-store',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => Object.fromEntries(PERSISTED_COLLECTIONS.map((collection) => [collection, state[collection]])),
    version: 1,
    migrate: (persisted) => validPersistedData(persisted),
    merge: (persisted, current) => ({ ...current, ...validPersistedData(persisted) }),
  }),
);

function exposeBillingAliases(state) {
  const aliases = {
    invoiceItems: () => state.invoices.flatMap((invoice) => invoice.lineItems),
    invoiceAdjustments: () => state.invoices.flatMap((invoice) => invoice.lineItems.filter(
      (item) => ['Adjustment', 'Discount'].includes(item.type),
    )),
    rentGenerationRecords: () => state.invoices.flatMap((invoice) => invoice.lineItems
      .filter((item) => ['Monthly Rent', 'Prorated Rent'].includes(item.type))
      .map((item) => ({ ...item, invoiceNumber: invoice.invoiceNumber, residentId: invoice.residentId, periodStart: invoice.periodStart }))),
    recurringCharges: () => state.recurringRules,
    recurringChargeApplications: () => state.additionalCharges.filter((charge) => charge.isRecurring),
    lateFeeRecords: () => state.invoices.flatMap((invoice) => invoice.lineItems
      .filter((item) => item.type === 'Late Fee')
      .map((item) => ({ ...item, invoiceNumber: invoice.invoiceNumber, residentId: invoice.residentId, status: invoice.status }))),
    billingSettings: () => state.settings,
    billingActivities: () => state.activities,
  };
  for (const [name, read] of Object.entries(aliases)) {
    Object.defineProperty(state, name, {
      configurable: true,
      enumerable: false,
      get() { return read(); },
    });
  }
}

exposeBillingAliases(useBillingStore.getState());
useBillingStore.subscribe(exposeBillingAliases);

export const billingStore = useBillingStore;
export default useBillingStore;
