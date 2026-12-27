import { useBillingStore } from '@/features/billing/store/billingStore';
import { normalizeInvoice } from '@/features/billing/utils/billingCalculations';

function billingAllocation(allocation) {
  return {
    id: allocation.id,
    invoiceId: allocation.invoiceId,
    amount: allocation.amount,
    allocatedAt: allocation.allocatedAt,
    status: allocation.status,
    adapter: 'payment-store',
    reference: allocation.paymentId,
    readOnly: false,
  };
}

export function syncInvoicePaymentAllocations(invoiceId, allocations) {
  const invoice = useBillingStore.getState().invoices.find((item) => item.id === invoiceId);
  if (!invoice) return null;
  const synced = allocations
    .filter((allocation) => allocation.invoiceId === invoiceId && ['Allocated', 'Confirmed'].includes(allocation.status))
    .map(billingAllocation);
  const updated = normalizeInvoice({ ...invoice, paymentAllocations: synced, updatedAt: new Date().toISOString() });
  useBillingStore.setState((state) => ({
    invoices: state.invoices.map((item) => (item.id === invoiceId ? updated : item)),
  }));
  return updated;
}

export function syncBillingPaymentAllocations(allocations, invoiceIds = []) {
  const ids = invoiceIds.length
    ? [...new Set(invoiceIds)]
    : [...new Set(allocations.map((allocation) => allocation.invoiceId))];
  return ids.map((invoiceId) => syncInvoicePaymentAllocations(invoiceId, allocations)).filter(Boolean);
}

export function removePaymentFromBilling(invoiceId, paymentId, allocations) {
  const remaining = allocations.filter((allocation) => (
    allocation.invoiceId === invoiceId && allocation.paymentId !== paymentId
  ));
  return syncInvoicePaymentAllocations(invoiceId, remaining);
}
