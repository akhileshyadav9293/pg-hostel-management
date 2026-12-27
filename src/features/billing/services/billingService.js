import { demoReadOnlyPaymentAllocations } from '../data/billingMockData';

// Billing deliberately owns no payment records. This adapter exposes immutable
// allocations solely to derive a demo invoice's paid amount and balance.
export function getDemoPaymentAllocations(invoiceId) {
  return demoReadOnlyPaymentAllocations.filter((allocation) => allocation.invoiceId === invoiceId);
}

export function attachDemoPaymentAllocations(invoice) {
  const paymentAllocations = Object.freeze(
    getDemoPaymentAllocations(invoice.id).map((allocation) => Object.freeze({ ...allocation })),
  );
  return { ...invoice, paymentAllocations };
}

export function isReadOnlyPaymentAllocation(allocation) {
  return allocation?.adapter === 'demo-read-only' && allocation?.readOnly === true;
}
