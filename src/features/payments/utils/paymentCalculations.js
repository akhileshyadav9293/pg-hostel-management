export const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function activePaymentAllocations(allocations = [], paymentId = '') {
  return allocations.filter((allocation) => (
    (!paymentId || allocation.paymentId === paymentId)
    && ['Allocated', 'Confirmed'].includes(allocation.status)
  ));
}

export function calculateAllocatedAmount(allocations = [], paymentId = '') {
  return roundMoney(activePaymentAllocations(allocations, paymentId)
    .reduce((total, allocation) => total + (Number(allocation.amount) || 0), 0));
}

export function calculateUnallocatedAmount(payment, allocations = []) {
  if (!payment || ['Cancelled', 'Reversed'].includes(payment.status)) return 0;
  return roundMoney(Math.max(0, Number(payment.amount) - calculateAllocatedAmount(allocations, payment.id)));
}

export function calculateInvoicePayments(invoiceId, allocations = [], payments = []) {
  const matching = activePaymentAllocations(allocations).filter((allocation) => allocation.invoiceId === invoiceId);
  const activePaymentIds = new Set(payments
    .filter((payment) => payment.status === 'Completed')
    .map((payment) => payment.id));
  return roundMoney(matching
    .filter((allocation) => !payments.length || activePaymentIds.has(allocation.paymentId))
    .reduce((total, allocation) => total + Number(allocation.amount || 0), 0));
}

export function summarizePropertyCollections(state, propertyId, filters = {}) {
  const payments = state.payments.filter((payment) => (
    payment.propertyId === propertyId
    && payment.status === 'Completed'
    && payment.category !== 'Security Deposit'
    && (!filters.fromDate || payment.paymentDate >= filters.fromDate)
    && (!filters.toDate || payment.paymentDate <= filters.toDate)
  ));
  const byMethod = payments.reduce((summary, payment) => {
    summary[payment.paymentMethod] = roundMoney((summary[payment.paymentMethod] || 0) + payment.amount);
    return summary;
  }, {});
  return {
    propertyId,
    fromDate: filters.fromDate ?? '',
    toDate: filters.toDate ?? '',
    paymentCount: payments.length,
    collectedAmount: roundMoney(payments.reduce((total, payment) => total + payment.amount, 0)),
    allocatedAmount: roundMoney(payments.reduce(
      (total, payment) => total + calculateAllocatedAmount(state.allocations, payment.id),
      0,
    )),
    byMethod,
    payments,
  };
}
