export const DUPLICATE_PROTECTED_TYPES = ['Monthly Rent', 'Recurring Charge', 'Late Fee'];

export function duplicateInvoiceItemError(lineItems = []) {
  const protectedItems = lineItems.filter((item) => item.status !== 'Cancelled');
  for (const type of DUPLICATE_PROTECTED_TYPES) {
    const matches = protectedItems.filter((item) => item.type === type);
    if (matches.length > 1) return `Only one ${type.toLowerCase()} item can be added to an invoice.`;
    if (matches.some((item, index) => matches.some((other, otherIndex) => (
      index !== otherIndex && (
        (item.sourceId && item.sourceId === other.sourceId)
        || (item.recurringRuleId && item.recurringRuleId === other.recurringRuleId)
        || (item.chargeCode && item.chargeCode === other.chargeCode)
      )
    )))) return `Duplicate ${type.toLowerCase()} source.`;
  }
  return null;
}

export function validateInvoiceLineItems(lineItems = []) {
  if (!Array.isArray(lineItems) || !lineItems.length) return 'An invoice requires at least one line item.';
  const identifiers = new Set();
  for (const item of lineItems.filter((candidate) => candidate.status !== 'Cancelled')) {
    const key = [item.type, item.sourceType, item.sourceId, item.recurringRuleId, item.chargeCode]
      .filter(Boolean)
      .join(':');
    if (key && identifiers.has(key)) return `Duplicate invoice line item: ${key}.`;
    if (key) identifiers.add(key);
  }
  return duplicateInvoiceItemError(lineItems);
}

export function canEditInvoice(invoice) {
  return invoice?.status === 'Draft' || invoice?.lifecycleStatus === 'Draft';
}

export function findCheckoutBlockers(invoices = [], residentId, referenceDate = new Date().toISOString().slice(0, 10)) {
  return invoices.filter((invoice) => (
    invoice.residentId === residentId
    && !['Draft', 'Cancelled', 'Voided', 'Paid'].includes(invoice.status)
    && (Number(invoice.balance) || Number(invoice.balanceAmount) || 0) > 0
  ));
}

export function checkoutEligibility(invoices, residentId, referenceDate) {
  const blockers = findCheckoutBlockers(invoices, residentId, referenceDate);
  return {
    eligible: blockers.length === 0,
    outstandingBalance: blockers.reduce((sum, invoice) => sum + (Number(invoice.balance) || 0), 0),
    invoiceIds: blockers.map((invoice) => invoice.id),
    blockers,
    reason: blockers.length ? 'Outstanding invoice balance must be settled before check-out.' : '',
  };
}
