const DAY = 24 * 60 * 60 * 1000;

export const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function daysBetween(startDate, endDate) {
  const start = Date.parse(`${startDate}T00:00:00.000Z`);
  const end = Date.parse(`${endDate}T00:00:00.000Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
  return Math.floor((end - start) / DAY) + 1;
}

export function daysInMonth(dateValue) {
  const date = new Date(`${dateValue.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return 0;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
}

export function clampDateRange(startDate, endDate, boundaryStart, boundaryEnd) {
  const dates = [startDate, endDate, boundaryStart, boundaryEnd];
  if (dates.some((value) => !/^\d{4}-\d{2}-\d{2}$/.test(value))) {
    return { startDate: '', endDate: '', days: 0 };
  }
  const start = [startDate, boundaryStart].sort().at(-1);
  const end = [endDate, boundaryEnd].sort()[0];
  return { startDate: start, endDate: end, days: end >= start ? daysBetween(start, end) : 0 };
}

export function calculateProratedRent(monthlyRent, stayStart, stayEnd, periodStart, periodEnd, method = 'calendar-days') {
  const rate = Math.max(0, Number(monthlyRent) || 0);
  if (!rate) return 0;
  const range = clampDateRange(stayStart, stayEnd, periodStart, periodEnd);
  if (!range.days) return 0;
  const denominator = method === 'fixed-30'
    ? 30
    : daysInMonth(periodStart);
  return roundMoney((rate / Math.max(1, denominator)) * range.days);
}

export const calculateLineItemAmount = (item) =>
  roundMoney(Math.max(0, Number(item.quantity ?? 1) || 0) * Math.max(0, Number(item.unitPrice ?? item.amount ?? 0) || 0));

export function calculateInvoiceTotals(lineItems = [], options = {}) {
  const subtotal = roundMoney(lineItems.reduce((sum, item) => sum + calculateLineItemAmount(item), 0));
  const discount = roundMoney(Math.min(subtotal, Math.max(0, Number(options.discount ?? options.discountAmount ?? 0) || 0)));
  const taxableAmount = roundMoney(subtotal - discount);
  const taxRate = Math.max(0, Number(options.taxRate ?? 0) || 0);
  const taxInclusive = options.taxMode === 'Inclusive';
  const taxAmount = taxInclusive && taxRate > 0
    ? roundMoney(taxableAmount - taxableAmount / (1 + taxRate / 100))
    : roundMoney(taxableAmount * (taxRate / 100));
  const totalAmount = taxInclusive ? taxableAmount : roundMoney(taxableAmount + taxAmount);
  return { subtotal, discount, taxRate, taxAmount, totalAmount };
}

export function calculatePaidAmount(paymentAllocations = []) {
  return roundMoney(paymentAllocations.reduce((sum, allocation) => (
    allocation.status === 'Allocated' || allocation.status === 'Confirmed'
      ? sum + (Number(allocation.amount) || 0)
      : sum
  ), 0));
}

export function calculateBalance(totalAmount, paymentAllocations = []) {
  return roundMoney(Math.max(0, (Number(totalAmount) || 0) - calculatePaidAmount(paymentAllocations)));
}

export function deriveInvoiceStatus(invoice, referenceDate = new Date().toISOString().slice(0, 10)) {
  const lifecycle = invoice.lifecycleStatus ?? invoice.status;
  if (lifecycle === 'Draft' || lifecycle === 'Cancelled' || lifecycle === 'Voided') return lifecycle;
  const total = roundMoney(invoice.totalAmount);
  const paid = calculatePaidAmount(invoice.paymentAllocations);
  if (total <= 0 || paid >= total) return 'Paid';
  if (paid > 0) return 'Partially Paid';
  if (invoice.dueDate && referenceDate > invoice.dueDate) return 'Overdue';
  return 'Unpaid';
}

export function daysPastDue(dueDate, referenceDate = new Date().toISOString().slice(0, 10)) {
  const due = Date.parse(`${dueDate}T00:00:00.000Z`);
  const reference = Date.parse(`${referenceDate}T00:00:00.000Z`);
  return Number.isFinite(due) && Number.isFinite(reference) && reference > due
    ? Math.floor((reference - due) / DAY)
    : 0;
}

export function calculateLateFee(invoice, config, referenceDate = new Date().toISOString().slice(0, 10)) {
  const overdueDays = daysPastDue(invoice.dueDate, referenceDate);
  if (overdueDays <= Number(config.gracePeriodDays ?? 0)) return 0;
  const balance = calculateBalance(invoice.totalAmount, invoice.paymentAllocations);
  if (balance <= 0) return 0;
  const base = config.type === 'Percentage' ? balance * (Number(config.value) || 0) / 100 : Number(config.value) || 0;
  const amount = config.frequency === 'Daily'
    ? base * Math.max(1, overdueDays - Number(config.gracePeriodDays ?? 0))
    : config.frequency === 'Per Week'
      ? base * Math.max(1, Math.ceil((overdueDays - Number(config.gracePeriodDays ?? 0)) / 7))
      : base;
  return roundMoney(Math.max(0, Math.min(amount, Number(config.maxAmount ?? Number.POSITIVE_INFINITY))));
}

export function normalizeInvoice(invoice, referenceDate = invoice?.referenceDate) {
  const totals = calculateInvoiceTotals(invoice.lineItems, invoice);
  const paidAmount = calculatePaidAmount(invoice.paymentAllocations);
  const balance = calculateBalance(totals.totalAmount, invoice.paymentAllocations);
  return {
    ...invoice,
    ...totals,
    paidAmount,
    balance,
    balanceAmount: balance,
    status: deriveInvoiceStatus({ ...invoice, ...totals }, referenceDate),
  };
}
