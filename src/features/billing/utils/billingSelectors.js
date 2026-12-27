import { calculateBalance } from './billingCalculations';

export const selectInvoicesForResident = (state, residentId) =>
  state.invoices.filter((invoice) => invoice.residentId === residentId);

export const selectInvoicesForProperty = (state, propertyId) =>
  state.invoices.filter((invoice) => invoice.propertyId === propertyId);

export const selectOpenInvoices = (state) =>
  state.invoices.filter((invoice) => !['Draft', 'Cancelled', 'Voided', 'Paid'].includes(invoice.status));

export const selectInvoiceHistory = (state, residentId) =>
  selectInvoicesForResident(state, residentId)
    .slice()
    .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));

export function selectBillingSummary(state, filters = {}) {
  let invoices = state.invoices;
  if (filters.residentId) invoices = invoices.filter((item) => item.residentId === filters.residentId);
  if (filters.propertyId) invoices = invoices.filter((item) => item.propertyId === filters.propertyId);
  if (filters.month) invoices = invoices.filter((item) => item.periodStart.startsWith(filters.month));
  const billable = invoices.filter((invoice) => !['Draft', 'Cancelled', 'Voided'].includes(invoice.status));
  const totalInvoiced = billable.reduce((sum, invoice) => sum + invoice.totalAmount, 0);
  const totalPaid = billable.reduce((sum, invoice) => sum + invoice.paidAmount, 0);
  const outstandingBalance = billable.reduce((sum, invoice) => sum + calculateBalance(invoice.totalAmount, invoice.paymentAllocations), 0);
  return {
    invoiceCount: billable.length,
    totalInvoiced,
    totalPaid,
    outstandingBalance,
    overdueAmount: billable.filter((invoice) => invoice.status === 'Overdue').reduce((sum, invoice) => sum + invoice.balance, 0),
    paidCount: billable.filter((invoice) => invoice.status === 'Paid').length,
    overdueCount: billable.filter((invoice) => invoice.status === 'Overdue').length,
    draftCount: invoices.filter((invoice) => invoice.status === 'Draft').length,
  };
}
