import { calculateRefundableAmount } from './depositCalculations';
import { activePaymentAllocations } from './paymentCalculations';

export function validateResidentPaymentIdentity(payment, resident, invoice, allocation) {
  if (!resident || resident.id !== payment.residentId) return 'Resident not found.';
  if (payment.residentName && resident.fullName !== payment.residentName) {
    return 'Resident identity does not match the resident profile.';
  }
  if (payment.propertyId !== resident.propertyId) return 'Payment property does not match the resident.';
  if (invoice && invoice.residentId !== payment.residentId) return 'Invoice does not belong to this resident.';
  if (invoice && invoice.propertyId !== payment.propertyId) return 'Invoice does not belong to this property.';
  if (allocation && allocation.residentId !== payment.residentId) return 'Allocation does not belong to this resident.';
  for (const field of ['propertyId', 'buildingId', 'floorId', 'roomId', 'bedId']) {
    if (allocation && payment[field] && allocation[field] !== payment[field]) {
      return 'Payment hierarchy does not match the selected allocation.';
    }
  }
  return null;
}

export function validateAllocation(payment, invoice, amount, state) {
  if (!payment) return 'Payment not found.';
  if (payment.status !== 'Completed') return 'Only completed payments can be allocated.';
  if (!invoice) return 'Invoice not found.';
  if (invoice.residentId !== payment.residentId) return 'Payment and invoice residents do not match.';
  if (invoice.propertyId !== payment.propertyId) return 'Payment and invoice properties do not match.';
  if (['Draft', 'Cancelled', 'Voided'].includes(invoice.status)) return 'Only issued invoices can receive allocations.';
  const requested = Number(amount);
  if (!Number.isFinite(requested) || requested <= 0) return 'Allocation amount must be greater than zero.';
  const allocated = activePaymentAllocations(state.allocations, payment.id)
    .reduce((total, item) => total + Number(item.amount || 0), 0);
  if (requested + allocated > Number(payment.amount) + 0.001) return 'Allocation exceeds the payment amount.';
  if (requested > Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount)) + 0.001) {
    return 'Allocation exceeds the invoice balance.';
  }
  return null;
}

export function validateDepositCollection(deposit, amount, expectedAmount, allowAdditional = false) {
  if (!deposit) return 'Security deposit not found.';
  if (deposit.status !== 'Active') return 'Collections can only be added to an active deposit.';
  if (amount <= 0) return 'Collection amount must be greater than zero.';
  if (!allowAdditional && expectedAmount + amount > Number(deposit.expectedAmount) + 0.001) {
    return 'Collection exceeds the expected security deposit.';
  }
  return null;
}

export function validateRefundAmount(state, depositId, amount, excludeRefundId = '') {
  const deposit = state.deposits.find((item) => item.id === depositId);
  if (!deposit) return 'Security deposit not found.';
  if (deposit.status === 'Cancelled') return 'A cancelled deposit cannot be refunded.';
  const refundable = calculateRefundableAmount({
    ...state,
    refunds: state.refunds.filter((refund) => refund.id !== excludeRefundId),
  }, depositId);
  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) return 'Refund amount must be greater than zero.';
  if (Number(amount) > Math.max(0, refundable) + 0.001) return 'Refund exceeds the refundable deposit balance.';
  return null;
}

export function validateDeduction(state, depositId, amount, excludeDeductionId = '') {
  const deposit = state.deposits.find((item) => item.id === depositId);
  if (!deposit) return 'Security deposit not found.';
  const committed = state.depositDeductions
    .filter((deduction) => (
      deduction.id !== excludeDeductionId
      && deduction.depositId === depositId
      && deduction.status === 'Approved'
    ))
    .reduce((total, deduction) => total + Number(deduction.amount || 0), 0);
  const collected = state.depositCollections
    .filter((collection) => collection.depositId === depositId && collection.status === 'Collected')
    .reduce((total, collection) => total + Number(collection.amount || 0), 0);
  const committedRefunds = state.refunds
    .filter((refund) => refund.depositId === depositId && ['Approved', 'Completed'].includes(refund.status))
    .reduce((total, refund) => total + Number(refund.amount || 0), 0);
  if (Number(amount) <= 0) return 'Deduction amount must be greater than zero.';
  if (committed + committedRefunds + Number(amount) > collected + 0.001) return 'Deduction exceeds the refundable deposit balance.';
  return null;
}
