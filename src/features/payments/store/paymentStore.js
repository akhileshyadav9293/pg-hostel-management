import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useBillingStore } from '@/features/billing/store/billingStore';
import { useBookingStore } from '@/features/bookings/store/bookingStore';
import { useCheckInOutStore } from '@/features/check-in-out/store/checkInOutStore';
import { usePropertyStore } from '@/features/properties/store/propertyStore';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';
import { paymentDemoData } from '../data/paymentMockData';
import {
  depositCollectionInputSchema,
  depositCollectionSchema,
  depositDeductionInputSchema,
  depositDeductionSchema,
  depositInputSchema,
  depositSchema,
  paymentActivityInputSchema,
  paymentActivitySchema,
  paymentAllocationSchema,
  paymentDataSchema,
  paymentInputSchema,
  paymentSchema,
  paymentSettingsSchema,
  receiptInputSchema,
  receiptSchema,
  refundInputSchema,
  refundSchema,
  settlementInputSchema,
  settlementSchema,
} from '../schemas/paymentSchemas';
import {
  removePaymentFromBilling,
  syncBillingPaymentAllocations,
  syncInvoicePaymentAllocations,
} from '../services/paymentBillingService';
import {
  calculateDepositBalance as deriveDepositBalance,
  calculateRefundableAmount as deriveRefundableAmount,
} from '../utils/depositCalculations';
import {
  calculateAllocatedAmount,
  calculateInvoicePayments,
  calculateUnallocatedAmount,
  summarizePropertyCollections,
} from '../utils/paymentCalculations';
import {
  validateAllocation,
  validateDeduction,
  validateDepositCollection,
  validateRefundAmount,
  validateResidentPaymentIdentity,
} from '../utils/paymentValidators';

const PERSISTED_COLLECTIONS = [
  'payments', 'allocations', 'receipts', 'deposits', 'depositCollections',
  'depositDeductions', 'refunds', 'settlements', 'activities', 'settings',
];
const ACTOR = 'Property Manager';
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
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
  if (!persisted || typeof persisted !== 'object') return paymentDemoData;
  const candidate = {
    ...paymentDemoData,
    ...persisted,
    settings: { ...paymentDemoData.settings, ...(persisted.settings ?? {}) },
  };
  const result = paymentDataSchema.safeParse(candidate);
  return result.success ? result.data : paymentDemoData;
}

function makeNextId(state, collection, prefix, sequenceKey) {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  const maximum = state[collection].reduce((max, item) => {
    const match = pattern.exec(item.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  let sequence = Math.max(maximum + 1, Number(state.settings[sequenceKey]) || 1);
  let id = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  while (state[collection].some((item) => item.id === id)) {
    sequence += 1;
    id = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  }
  return { id, sequence: sequence + 1 };
}

function generatedId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function findAllocation(input) {
  const rooms = useRoomManagementStore.getState();
  if (input.allocationId) return rooms.allocations.find((item) => item.id === input.allocationId) ?? null;
  return rooms.getActiveAllocationForResident(input.residentId);
}

function normalizeIdentity(input) {
  const resident = useResidentStore.getState().getResidentById(input.residentId);
  const allocation = findAllocation(input);
  if (!resident && !allocation) return input;
  return {
    ...input,
    residentName: input.residentName ?? resident?.fullName ?? allocation?.residentName,
    allocationId: input.allocationId ?? allocation?.id ?? '',
    propertyId: input.propertyId ?? allocation?.propertyId ?? resident?.propertyId,
    buildingId: input.buildingId ?? allocation?.buildingId ?? resident?.buildingId ?? '',
    floorId: input.floorId ?? allocation?.floorId ?? resident?.floorId ?? '',
    roomId: input.roomId ?? allocation?.roomId ?? resident?.roomId ?? '',
    bedId: input.bedId ?? allocation?.bedId ?? resident?.bedId ?? '',
  };
}

function validateIdentity(input) {
  const resident = useResidentStore.getState().getResidentById(input.residentId);
  if (!usePropertyStore.getState().getPropertyById(input.propertyId)) return 'Property not found.';
  const invoice = input.invoiceId ? useBillingStore.getState().getInvoiceById(input.invoiceId) : null;
  if (input.invoiceId && !invoice) return 'Invoice not found.';
  const allocation = input.allocationId ? findAllocation(input) : null;
  if (input.allocationId && !allocation) return 'Allocation not found.';
  const baseError = validateResidentPaymentIdentity(input, resident, invoice, allocation);
  if (baseError) return baseError;
  if (input.bookingId && !useBookingStore.getState().getBookingById(input.bookingId)) return 'Booking not found.';
  if (input.checkInId && !useCheckInOutStore.getState().getCheckInById(input.checkInId)) return 'Check-in not found.';
  return null;
}

function parentIdentityMatches(parent, input) {
  return !['residentId', 'propertyId', 'buildingId', 'floorId', 'roomId', 'bedId', 'allocationId']
    .some((field) => parent[field] && input[field] && parent[field] !== input[field]);
}

function createStoreActions(set, get) {
  const replace = (collection, id, record) => {
    set({ [collection]: get()[collection].map((item) => (item.id === id ? record : item)) });
  };
  const log = (input) => {
    const parsed = paymentActivityInputSchema.parse(input);
    const entry = paymentActivitySchema.parse({
      ...parsed,
      id: generatedId('payment-activity'),
      at: now(),
      by: ACTOR,
    });
    set({ activities: [entry, ...get().activities] });
  };

  const syncPaymentInvoices = (allocations, invoiceIds = []) => {
    syncBillingPaymentAllocations(allocations, invoiceIds);
  };

  return {
    ...paymentDemoData,

    addPayment(input) {
      const normalized = normalizeIdentity(input);
      const parsedInput = parse(paymentInputSchema, normalized);
      if (parsedInput.error) return fail(parsedInput.error, parsedInput.issues);
      const identity = validateIdentity(parsedInput.data);
      if (identity) return fail(identity);
      if (parsedInput.data.status === 'Reversed' || parsedInput.data.status === 'Cancelled') {
        return fail('Use cancellation or reversal after creating a payment.');
      }
      if (
        get().payments.some((item) => (
          item.status !== 'Cancelled'
          && item.status !== 'Reversed'
          && (item.submissionId && item.submissionId === normalized.submissionId
            || normalized.transactionReference && item.transactionReference === normalized.transactionReference && item.paymentDate === normalized.paymentDate)
        ))
      ) {
        return fail('A matching payment submission already exists.');
      }
      const next = makeNextId(get(), 'payments', get().settings.paymentPrefix, 'paymentSequence');
      const timestamp = now();
      const payment = paymentSchema.parse({
        ...parsedInput.data,
        id: next.id,
        paymentNumber: next.id,
        cancelledAt: '',
        reversedAt: '',
        cancellationReason: '',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const allocationRequests = input.allocations?.length
        ? input.allocations
        : input.invoiceId && payment.status === 'Completed'
          ? [{ invoiceId: input.invoiceId, amount: input.allocationAmount ?? payment.amount }]
          : [];
      const requestedByInvoice = allocationRequests.reduce((result, request) => {
        result[request.invoiceId] = (result[request.invoiceId] ?? 0) + Number(request.amount || 0);
        return result;
      }, {});
      for (const [invoiceId, amount] of Object.entries(requestedByInvoice)) {
        const invoice = useBillingStore.getState().getInvoiceById(invoiceId);
        if (!invoice) return fail('Invoice not found.');
        if (amount > Math.max(0, invoice.totalAmount - invoice.paidAmount) + 0.001) {
          return fail('Allocations exceed the invoice balance.');
        }
      }
      const newAllocations = [];
      for (const request of allocationRequests) {
        const invoice = useBillingStore.getState().getInvoiceById(request.invoiceId);
        const error = validateAllocation(payment, invoice, request.amount, {
          allocations: [...get().allocations, ...newAllocations],
        });
        if (error) return fail(error);
        newAllocations.push(paymentAllocationSchema.parse({
          id: generatedId('PAL'),
          paymentId: payment.id,
          invoiceId: request.invoiceId,
          amount: request.amount,
          allocatedAt: timestamp,
          status: 'Confirmed',
          reversedAt: '',
          createdAt: timestamp,
          updatedAt: timestamp,
        }));
      }
      set({
        payments: [payment, ...get().payments],
        allocations: [...newAllocations, ...get().allocations],
        settings: { ...get().settings, paymentSequence: next.sequence },
      });
      syncPaymentInvoices(get().allocations, newAllocations.map((item) => item.invoiceId));
      log({
        paymentId: payment.id,
        invoiceId: payment.invoiceId,
        residentId: payment.residentId,
        propertyId: payment.propertyId,
        type: 'payment-added',
        title: 'Payment recorded',
        description: `${payment.paymentNumber} was recorded for ${payment.residentName}.`,
        details: { amount: payment.amount, paymentMethod: payment.paymentMethod },
      });
      if (get().settings.autoGenerateReceipt && payment.status === 'Completed') get().generateReceipt(payment.id);
      return ok(payment);
    },

    updatePayment(id, input) {
      const existing = get().getPaymentById(id);
      if (!existing) return fail('Payment not found.');
      if (existing.status !== 'Pending') return fail('Only pending payments can be updated.');
      const parsedInput = parse(paymentInputSchema, normalizeIdentity({ ...existing, ...input, id }));
      if (parsedInput.error) return fail(parsedInput.error, parsedInput.issues);
      const identity = validateIdentity(parsedInput.data);
      if (identity) return fail(identity);
      if (parsedInput.data.status !== 'Pending' && parsedInput.data.status !== 'Completed') {
        return fail('Use cancellation or reversal workflows.');
      }
      const updated = paymentSchema.parse({
        ...existing,
        ...parsedInput.data,
        id,
        paymentNumber: existing.paymentNumber,
        createdAt: existing.createdAt,
        updatedAt: now(),
      });
      replace('payments', id, updated);
      log({ paymentId: id, residentId: updated.residentId, propertyId: updated.propertyId, type: 'payment-updated', title: 'Payment updated', description: `${id} was updated.` });
      if (updated.status === 'Completed' && updated.invoiceId) get().allocatePayment(id, updated.invoiceId, input.allocationAmount ?? updated.amount);
      return ok(updated);
    },

    cancelPayment(id, reason = '') {
      const existing = get().getPaymentById(id);
      if (!existing) return fail('Payment not found.');
      if (['Cancelled', 'Reversed'].includes(existing.status)) return fail('Payment is already inactive.');
      const timestamp = now();
      const updated = paymentSchema.parse({
        ...existing,
        status: 'Cancelled',
        cancelledAt: timestamp,
        cancellationReason: reason,
        updatedAt: timestamp,
      });
      const invoiceIds = [...new Set(get().allocations.filter((item) => item.paymentId === id).map((item) => item.invoiceId))];
      const allocations = get().allocations.map((item) => item.paymentId === id
        ? { ...item, status: 'Reversed', reversedAt: timestamp, updatedAt: timestamp }
        : item);
      const receipts = get().receipts.map((item) => item.paymentId === id
        ? { ...item, status: 'Cancelled', updatedAt: timestamp }
        : item);
      set({
        payments: get().payments.map((item) => item.id === id ? updated : item),
        allocations,
        receipts,
      });
      invoiceIds.forEach((invoiceId) => removePaymentFromBilling(invoiceId, id, allocations));
      log({ paymentId: id, invoiceId: existing.invoiceId, residentId: existing.residentId, propertyId: existing.propertyId, type: 'payment-cancelled', title: 'Payment cancelled', description: reason || `${id} was cancelled.` });
      return ok(updated);
    },

    reversePayment(id, reason = '') {
      const existing = get().getPaymentById(id);
      if (!existing) return fail('Payment not found.');
      if (existing.status !== 'Completed') return fail('Only completed payments can be reversed.');
      const timestamp = now();
      const updated = paymentSchema.parse({
        ...existing,
        status: 'Reversed',
        reversedAt: timestamp,
        cancellationReason: reason,
        updatedAt: timestamp,
      });
      const invoiceIds = [...new Set(get().allocations.filter((item) => item.paymentId === id).map((item) => item.invoiceId))];
      const allocations = get().allocations.map((item) => item.paymentId === id
        ? { ...item, status: 'Reversed', reversedAt: timestamp, updatedAt: timestamp }
        : item);
      set({
        payments: get().payments.map((item) => item.id === id ? updated : item),
        allocations,
        receipts: get().receipts.map((item) => item.paymentId === id ? { ...item, status: 'Void', updatedAt: timestamp } : item),
      });
      invoiceIds.forEach((invoiceId) => removePaymentFromBilling(invoiceId, id, allocations));
      log({ paymentId: id, invoiceId: existing.invoiceId, residentId: existing.residentId, propertyId: existing.propertyId, type: 'payment-reversed', title: 'Payment reversed', description: reason || `${id} was reversed.` });
      return ok(updated);
    },

    allocatePayment(paymentId, invoiceOrInput, amount) {
      const payment = get().getPaymentById(paymentId);
      const input = typeof invoiceOrInput === 'object' ? invoiceOrInput : { invoiceId: invoiceOrInput, amount };
      const invoice = useBillingStore.getState().getInvoiceById(input.invoiceId);
      const error = validateAllocation(payment, invoice, input.amount, get());
      if (error) return fail(error);
      const timestamp = now();
      const allocation = paymentAllocationSchema.parse({
        id: generatedId('PAL'),
        paymentId,
        invoiceId: invoice.id,
        amount: input.amount,
        allocatedAt: input.allocatedAt ?? timestamp,
        status: input.status ?? 'Confirmed',
        reversedAt: '',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({ allocations: [allocation, ...get().allocations] });
      syncInvoicePaymentAllocations(invoice.id, get().allocations);
      log({ paymentId, invoiceId: invoice.id, residentId: payment.residentId, propertyId: payment.propertyId, type: 'payment-allocated', title: 'Payment allocated', description: `${input.amount} was allocated to ${invoice.id}.` });
      return ok(allocation);
    },

    generateReceipt(paymentId, input = {}) {
      const payment = get().getPaymentById(paymentId);
      if (!payment) return fail('Payment not found.');
      if (payment.status !== 'Completed') return fail('Receipts require a completed payment.');
      const existing = get().receipts.find((receipt) => receipt.paymentId === paymentId && receipt.status === 'Generated');
      if (existing) return ok(existing);
      const next = makeNextId(get(), 'receipts', get().settings.receiptPrefix, 'receiptSequence');
      const timestamp = now();
      const parsed = parse(receiptInputSchema, {
        paymentId,
        invoiceId: payment.invoiceId,
        residentId: payment.residentId,
        residentName: payment.residentName,
        propertyId: payment.propertyId,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        paymentDate: payment.paymentDate,
        issuedAt: timestamp,
        reference: input.reference ?? payment.reference,
        notes: input.notes ?? get().settings.receiptFooter,
      });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const receipt = receiptSchema.parse({
        ...parsed.data,
        id: next.id,
        receiptNumber: next.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({
        receipts: [receipt, ...get().receipts],
        payments: get().payments.map((item) => item.id === paymentId
          ? { ...item, receiptId: receipt.id, receiptNumber: receipt.receiptNumber, updatedAt: timestamp }
          : item),
        settings: { ...get().settings, receiptSequence: next.sequence },
      });
      log({ paymentId, receiptId: receipt.id, invoiceId: payment.invoiceId, residentId: payment.residentId, propertyId: payment.propertyId, type: 'receipt-generated', title: 'Receipt generated', description: `${receipt.receiptNumber} was generated.` });
      return ok(receipt);
    },

    addDeposit(input) {
      const normalized = normalizeIdentity(input);
      const parsed = parse(depositInputSchema, normalized);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const identity = validateIdentity(parsed.data);
      if (identity) return fail(identity);
      const checkOut = parsed.data.checkOutId ? useCheckInOutStore.getState().getCheckOutById(parsed.data.checkOutId) : null;
      if (parsed.data.checkOutId && (!checkOut || !parentIdentityMatches(checkOut, parsed.data))) {
        return fail('Check-out does not match the deposit.');
      }
      if (get().deposits.some((deposit) => (
        deposit.allocationId === parsed.data.allocationId && deposit.status !== 'Cancelled'
      ))) return fail('A security deposit already exists for this allocation.');
      const next = makeNextId(get(), 'deposits', get().settings.depositPrefix, 'depositSequence');
      const timestamp = now();
      const deposit = depositSchema.parse({
        ...parsed.data,
        id: next.id,
        depositNumber: next.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({
        deposits: [deposit, ...get().deposits],
        settings: { ...get().settings, depositSequence: next.sequence },
      });
      log({ depositId: deposit.id, residentId: deposit.residentId, propertyId: deposit.propertyId, type: 'deposit-added', title: 'Security deposit created', description: `${deposit.depositNumber} was created.` });
      return ok(deposit);
    },

    addDepositCollection(depositId, input = {}) {
      const normalized = typeof depositId === 'object' ? depositId : { ...input, depositId };
      const parsed = parse(depositCollectionInputSchema, normalized);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const deposit = get().getDepositById(parsed.data.depositId);
      const collected = get().depositCollections
        .filter((item) => item.depositId === parsed.data.depositId && item.status === 'Collected')
        .reduce((total, item) => total + item.amount, 0);
      const allowAdditional = normalized.depositType && normalized.depositType !== 'Standard Security Deposit';
      const error = validateDepositCollection(deposit, parsed.data.amount, collected, allowAdditional);
      if (error) return fail(error);
      const timestamp = now();
      const collection = depositCollectionSchema.parse({
        ...parsed.data,
        id: generatedId('DCL'),
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({ depositCollections: [collection, ...get().depositCollections] });
      log({ depositId: deposit.id, residentId: deposit.residentId, propertyId: deposit.propertyId, type: 'collection-added', title: 'Deposit collected', description: `${collection.amount} was collected for ${deposit.depositNumber}.` });
      return ok(collection);
    },
    collectSecurityDeposit(input) {
      const before = {
        payments: get().payments,
        allocations: get().allocations,
        receipts: get().receipts,
        deposits: get().deposits,
        depositCollections: get().depositCollections,
        activities: get().activities,
        settings: get().settings,
      };
      const existingDeposit = get().deposits.find((deposit) => (
        deposit.allocationId === input.allocationId && deposit.status !== 'Cancelled'
      ));
      const createdDeposit = existingDeposit && input.depositType !== 'Standard Security Deposit'
        ? ok(existingDeposit)
        : get().addDeposit(input);
      if (!createdDeposit.ok) return createdDeposit;
      const payment = get().addPayment({
        ...input,
        category: 'Security Deposit',
        amount: input.amount,
        invoiceId: '',
        status: 'Completed',
        transactionReference: input.transactionReference ?? input.reference ?? '',
      });
      if (!payment.ok) {
        set(before);
        return payment;
      }
      const collection = get().addDepositCollection(createdDeposit.data.id, {
        ...input,
        depositId: createdDeposit.data.id,
        status: 'Collected',
      });
      if (!collection.ok) {
        set(before);
        syncBillingPaymentAllocations(get().allocations);
        return collection;
      }
      replace('depositCollections', collection.data.id, {
        ...collection.data,
        depositType: input.depositType,
        paymentId: payment.data.id,
        receiptNumber: payment.data.receiptNumber,
      });
      return ok({
        deposit: createdDeposit.data,
        payment: get().getPaymentById(payment.data.id),
        collection: get().depositCollections.find((item) => item.id === collection.data.id),
      });
    },

    addDepositDeduction(depositId, input = {}) {
      const normalized = typeof depositId === 'object' ? depositId : { ...input, depositId };
      const parsed = parse(depositDeductionInputSchema, normalized);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const deposit = get().getDepositById(parsed.data.depositId);
      if (!deposit) return fail('Security deposit not found.');
      const deductionError = validateDeduction(get(), deposit.id, parsed.data.amount);
      if (deductionError) return fail(deductionError);
      if (get().depositDeductions.some((item) => (
        item.depositId === parsed.data.depositId
        && item.status !== 'Rejected'
        && item.category === parsed.data.category
        && item.amount === parsed.data.amount
        && item.description === parsed.data.description
      ))) {
        return fail('This deduction already exists for the deposit.');
      }
      if (parsed.data.status === 'Approved' && get().settings.requireDeductionApproval) {
        return fail('Use approveDeduction to approve a deduction.');
      }
      const timestamp = now();
      const deduction = depositDeductionSchema.parse({
        ...parsed.data,
        id: generatedId('DED'),
        residentId: deposit.residentId,
        residentName: deposit.residentName,
        propertyId: deposit.propertyId,
        approvedAt: '',
        rejectedAt: '',
        decisionReason: '',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({ depositDeductions: [deduction, ...get().depositDeductions] });
      log({ depositId: deposit.id, deductionId: deduction.id, residentId: deposit.residentId, propertyId: deposit.propertyId, type: 'deduction-added', title: 'Deposit deduction proposed', description: `${deduction.amount} was proposed as ${deduction.category}.` });
      return ok(deduction);
    },

    approveDeduction(id, reason = '') {
      const deduction = get().depositDeductions.find((item) => item.id === id);
      if (!deduction) return fail('Deposit deduction not found.');
      if (deduction.status !== 'Pending') return fail('Only pending deductions can be approved.');
      const error = validateDeduction(get(), deduction.depositId, deduction.amount, id);
      if (error) return fail(error);
      const timestamp = now();
      const updated = { ...deduction, status: 'Approved', approvedAt: timestamp, decisionReason: reason, updatedAt: timestamp };
      replace('depositDeductions', id, updated);
      const deposit = get().getDepositById(updated.depositId);
      log({ depositId: updated.depositId, deductionId: id, residentId: deposit?.residentId ?? '', propertyId: deposit?.propertyId ?? '', type: 'deduction-approved', title: 'Deduction approved', description: `${updated.amount} was approved.` });
      return ok(updated);
    },

    rejectDeduction(id, reason = '') {
      const deduction = get().depositDeductions.find((item) => item.id === id);
      if (!deduction) return fail('Deposit deduction not found.');
      if (deduction.status !== 'Pending') return fail('Only pending deductions can be rejected.');
      const timestamp = now();
      const updated = { ...deduction, status: 'Rejected', rejectedAt: timestamp, decisionReason: reason, updatedAt: timestamp };
      replace('depositDeductions', id, updated);
      const deposit = get().getDepositById(updated.depositId);
      log({ depositId: updated.depositId, deductionId: id, residentId: deposit?.residentId ?? '', propertyId: deposit?.propertyId ?? '', type: 'deduction-rejected', title: 'Deduction rejected', description: reason || `${id} was rejected.` });
      return ok(updated);
    },

    createRefund(input) {
      const parsed = parse(refundInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const deposit = get().getDepositById(parsed.data.depositId);
      if (!deposit) return fail('Security deposit not found.');
      const error = validateRefundAmount(get(), parsed.data.depositId, parsed.data.amount);
      if (error) return fail(error);
      if (get().refunds.some((refund) => (
        refund.depositId === parsed.data.depositId
        && ['Pending', 'Pending Approval', 'Approved', 'Processing'].includes(refund.status)
        && refund.amount === parsed.data.amount
        && refund.reference === parsed.data.reference
      ))) {
        return fail('A matching refund request is already active.');
      }
      if (parsed.data.status !== 'Pending') return fail('New refunds must start as pending.');
      const next = makeNextId(get(), 'refunds', get().settings.refundPrefix, 'refundSequence');
      const timestamp = now();
      const refund = refundSchema.parse({
        ...parsed.data,
        id: next.id,
        refundNumber: next.id,
        residentId: deposit.residentId,
        residentName: deposit.residentName,
        propertyId: deposit.propertyId,
        approvedAt: '',
        completedAt: '',
        rejectedAt: '',
        cancelledAt: '',
        decisionReason: '',
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({
        refunds: [refund, ...get().refunds],
        settings: { ...get().settings, refundSequence: next.sequence },
      });
      log({ refundId: refund.id, depositId: refund.depositId, residentId: deposit.residentId, propertyId: deposit.propertyId, type: 'refund-created', title: 'Refund requested', description: `${refund.amount} was requested for ${deposit.depositNumber}.` });
      return ok(refund);
    },

    approveRefund(id, reason = '') {
      const refund = get().refunds.find((item) => item.id === id);
      if (!refund) return fail('Refund not found.');
      if (refund.status !== 'Pending') return fail('Only pending refunds can be approved.');
      const error = validateRefundAmount(get(), refund.depositId, refund.amount, id);
      if (error) return fail(error);
      const timestamp = now();
      const updated = { ...refund, status: 'Approved', approvedAt: timestamp, decisionReason: reason, updatedAt: timestamp };
      replace('refunds', id, updated);
      const deposit = get().getDepositById(refund.depositId);
      log({ refundId: id, depositId: refund.depositId, residentId: deposit?.residentId ?? '', propertyId: deposit?.propertyId ?? '', type: 'refund-approved', title: 'Refund approved', description: `${refund.amount} was approved.` });
      return ok(updated);
    },

    rejectRefund(id, reason = '') {
      const refund = get().refunds.find((item) => item.id === id);
      if (!refund) return fail('Refund not found.');
      if (refund.status !== 'Pending') return fail('Only pending refunds can be rejected.');
      const updated = { ...refund, status: 'Rejected', rejectedAt: now(), decisionReason: reason, updatedAt: now() };
      replace('refunds', id, updated);
      const deposit = get().getDepositById(refund.depositId);
      log({ refundId: id, depositId: refund.depositId, residentId: deposit?.residentId ?? '', propertyId: deposit?.propertyId ?? '', type: 'refund-rejected', title: 'Refund rejected', description: reason || `${id} was rejected.` });
      return ok(updated);
    },

    completeRefund(id, reference = '') {
      const refund = get().refunds.find((item) => item.id === id);
      if (!refund) return fail('Refund not found.');
      if (refund.status !== 'Approved') return fail('Only approved refunds can be completed.');
      const updated = {
        ...refund,
        status: 'Completed',
        reference: reference || refund.reference,
        completedAt: now(),
        updatedAt: now(),
      };
      replace('refunds', id, updated);
      const deposit = get().getDepositById(refund.depositId);
      log({ refundId: id, depositId: refund.depositId, residentId: deposit?.residentId ?? '', propertyId: deposit?.propertyId ?? '', type: 'refund-completed', title: 'Refund completed', description: `${refund.amount} was refunded.` });
      return ok(updated);
    },

    cancelRefund(id, reason = '') {
      const refund = get().refunds.find((item) => item.id === id);
      if (!refund) return fail('Refund not found.');
      if (!['Pending', 'Approved'].includes(refund.status)) return fail('Only pending or approved refunds can be cancelled.');
      const updated = { ...refund, status: 'Cancelled', cancelledAt: now(), decisionReason: reason, updatedAt: now() };
      replace('refunds', id, updated);
      const deposit = get().getDepositById(refund.depositId);
      log({ refundId: id, depositId: refund.depositId, residentId: deposit?.residentId ?? '', propertyId: deposit?.propertyId ?? '', type: 'refund-cancelled', title: 'Refund cancelled', description: reason || `${id} was cancelled.` });
      return ok(updated);
    },

    calculateDepositBalance(depositOrId) {
      const depositId = typeof depositOrId === 'string' ? depositOrId : depositOrId?.id;
      return deriveDepositBalance(get(), depositId)?.refundableAmount ?? 0;
    },
    calculateRefundableAmount(depositOrId) {
      const depositId = typeof depositOrId === 'string' ? depositOrId : depositOrId?.id;
      return deriveRefundableAmount(get(), depositId);
    },

    createDepositSettlement(depositOrInput, input = {}) {
      const normalized = typeof depositOrInput === 'string'
        ? { ...input, depositId: depositOrInput }
        : { ...depositOrInput, ...input };
      const deposit = get().getDepositById(normalized.depositId);
      if (!deposit) return fail('Security deposit not found.');
      if (get().settlements.some((item) => item.depositId === deposit.id)) return fail('A settlement already exists for this deposit.');
      const parsed = parse(settlementInputSchema, {
        residentId: deposit.residentId,
        propertyId: deposit.propertyId,
        allocationId: deposit.allocationId,
        checkOutId: deposit.checkOutId,
        settlementDate: normalized.settlementDate ?? today(),
        status: normalized.status ?? 'Draft',
        notes: normalized.notes ?? '',
        depositId: deposit.id,
      });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const next = makeNextId(get(), 'settlements', get().settings.settlementPrefix, 'settlementSequence');
      const timestamp = now();
      const settlement = settlementSchema.parse({
        ...parsed.data,
        id: next.id,
        settlementNumber: next.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({
        settlements: [settlement, ...get().settlements],
        settings: { ...get().settings, settlementSequence: next.sequence },
      });
      log({ settlementId: settlement.id, depositId: deposit.id, residentId: deposit.residentId, propertyId: deposit.propertyId, type: 'settlement-created', title: 'Deposit settlement created', description: `${settlement.settlementNumber} was created.` });
      return ok({ settlement, balance: deriveDepositBalance(get(), deposit.id) });
    },

    getResidentPaymentHistory(residentId) {
      const payments = get().payments
        .filter((payment) => payment.residentId === residentId)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
      const depositIds = new Set(get().deposits.filter((deposit) => deposit.residentId === residentId).map((deposit) => deposit.id));
      return {
        payments,
        allocations: get().allocations.filter((allocation) => payments.some((payment) => payment.id === allocation.paymentId)),
        receipts: get().receipts.filter((receipt) => receipt.residentId === residentId),
        deposits: get().deposits.filter((deposit) => deposit.residentId === residentId),
        depositCollections: get().depositCollections.filter((item) => depositIds.has(item.depositId)),
        depositDeductions: get().depositDeductions.filter((item) => depositIds.has(item.depositId)),
        refunds: get().refunds.filter((item) => depositIds.has(item.depositId)),
        settlements: get().settlements.filter((item) => item.residentId === residentId),
        collectedRevenue: payments
          .filter((payment) => payment.status === 'Completed' && payment.category !== 'Security Deposit')
          .reduce((total, payment) => total + payment.amount, 0),
      };
    },

    getInvoicePaymentSummary(invoiceId) {
      const invoice = useBillingStore.getState().getInvoiceById(invoiceId);
      if (!invoice) return null;
      const allocations = get().allocations.filter((item) => item.invoiceId === invoiceId);
      const paymentIds = new Set(allocations.map((item) => item.paymentId));
      const payments = get().payments.filter((payment) => paymentIds.has(payment.id));
      const paidAmount = calculateInvoicePayments(invoiceId, allocations, payments);
      return {
        invoice,
        payments,
        allocations,
        receipts: get().receipts.filter((receipt) => receipt.invoiceId === invoiceId),
        paidAmount,
        balanceAmount: Math.max(0, invoice.totalAmount - paidAmount),
        unallocatedAmount: payments.reduce((total, payment) => total + calculateUnallocatedAmount(payment, allocations), 0),
      };
    },

    getPropertyCollectionSummary(propertyId, filters = {}) {
      return summarizePropertyCollections(get(), propertyId, filters);
    },

    getDashboardSummary(input = {}) {
      const todayDate = today();
      const month = todayDate.slice(0, 7);
      const propertyId = input.propertyId;
      const paymentInScope = (payment) => !propertyId || payment.propertyId === propertyId;
      const startByPeriod = input.period === 'today'
        ? todayDate
        : input.period === 'week'
          ? new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
          : input.period === 'month'
            ? `${month}-01`
            : input.period === 'year'
              ? `${month.slice(0, 4)}-01-01`
              : '';
      const completed = get().payments.filter((payment) => (
        paymentInScope(payment)
        && payment.status === 'Completed'
        && payment.category !== 'Security Deposit'
        && (!startByPeriod || payment.paymentDate >= startByPeriod)
      ));
      const invoices = useBillingStore.getState().invoices.filter((invoice) => !propertyId || invoice.propertyId === propertyId);
      const openInvoices = invoices.filter((invoice) => !['Draft', 'Cancelled', 'Voided', 'Paid'].includes(invoice.status));
      const deposits = get().deposits.filter((deposit) => !propertyId || deposit.propertyId === propertyId);
      return {
        totalCollections: completed.reduce((total, payment) => total + payment.amount, 0),
        todayCollection: completed.filter((payment) => payment.paymentDate === todayDate)
          .reduce((total, payment) => total + payment.amount, 0),
        monthCollection: completed.filter((payment) => payment.paymentDate.startsWith(month))
          .reduce((total, payment) => total + payment.amount, 0),
        pendingAmount: openInvoices.reduce((total, invoice) => total + invoice.balanceAmount, 0),
        partiallyPaidAmount: openInvoices.filter((invoice) => invoice.paidAmount > 0)
          .reduce((total, invoice) => total + invoice.balanceAmount, 0),
        failedCount: get().payments.filter((payment) => (
          paymentInScope(payment) && payment.status === 'Failed'
        )).length,
        totalRefunds: get().refunds.filter((refund) => (
          refund.status === 'Completed' && (!propertyId || refund.propertyId === propertyId)
        )).reduce((total, refund) => total + refund.amount, 0),
        depositsHeld: deposits.reduce((total, deposit) => total + get().calculateDepositBalance(deposit.id), 0),
      };
    },

    updateSettings(input) {
      const next = { ...get().settings, ...input };
      if (input?.refundApprovalRequired !== undefined) next.requireRefundApproval = input.refundApprovalRequired;
      if (input?.requireRefundApproval !== undefined) next.refundApprovalRequired = input.requireRefundApproval;
      if (input?.deductionApprovalRequired !== undefined) next.requireDeductionApproval = input.deductionApprovalRequired;
      if (input?.requireDeductionApproval !== undefined) next.deductionApprovalRequired = input.requireDeductionApproval;
      const parsed = parse(paymentSettingsSchema, next);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      set({ settings: parsed.data });
      return ok(parsed.data);
    },
    updatePaymentSettings(input) { return get().updateSettings(input); },
    getPaymentById(id) { return get().payments.find((item) => item.id === id) ?? null; },
    getReceiptById(id) { return get().receipts.find((item) => item.id === id) ?? null; },
    getDepositById(id) { return get().deposits.find((item) => item.id === id) ?? null; },
    getRefundById(id) { return get().refunds.find((item) => item.id === id) ?? null; },
    getUnallocatedAmount(paymentId) {
      const payment = get().getPaymentById(paymentId);
      return calculateUnallocatedAmount(payment, get().allocations);
    },
    getAllocatedAmount(paymentId) { return calculateAllocatedAmount(get().allocations, paymentId); },
    resetPaymentData() {
      set(paymentDemoData);
      syncBillingPaymentAllocations(paymentDemoData.allocations, paymentDemoData.allocations.map((item) => item.invoiceId));
      return ok(paymentDemoData);
    },
  };
}

export const usePaymentStore = create(
  persist(createStoreActions, {
    name: 'pg-hostel:payment-store',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => Object.fromEntries(PERSISTED_COLLECTIONS.map((collection) => [collection, state[collection]])),
    version: 1,
    migrate: (persisted) => validPersistedData(persisted),
    merge: (persisted, current) => ({ ...current, ...validPersistedData(persisted) }),
  }),
);

function exposePaymentAliases(state) {
  const aliases = {
    securityDeposits: () => state.deposits,
    collections: () => state.depositCollections,
    deductions: () => state.depositDeductions,
    refundRecords: () => state.refunds,
    paymentActivities: () => state.activities,
    paymentSettings: () => state.settings,
  };
  for (const [name, read] of Object.entries(aliases)) {
    Object.defineProperty(state, name, {
      configurable: true,
      enumerable: false,
      get() { return read(); },
    });
  }
}

exposePaymentAliases(usePaymentStore.getState());
usePaymentStore.subscribe(exposePaymentAliases);
syncBillingPaymentAllocations(
  usePaymentStore.getState().allocations,
  usePaymentStore.getState().allocations.map((item) => item.invoiceId),
);

export const paymentStore = usePaymentStore;
export default usePaymentStore;
