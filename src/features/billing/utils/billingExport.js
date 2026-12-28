import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { csvFile, shareOrDownloadFile } from '@/utils/shareFile';

const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

function download(filename, rows) {
  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n');
  return shareOrDownloadFile(csvFile(filename, csv), filename);
}

export function exportInvoicesCsv(invoices) {
  download('billing-invoices.csv', [
    ['Invoice', 'Resident', 'Resident ID', 'Property', 'Period Start', 'Period End', 'Due Date', 'Total', 'Paid', 'Balance', 'Status'],
    ...invoices.map((item) => [item.invoiceNumber, item.residentName, item.residentId, item.propertyId, item.periodStart, item.periodEnd, item.dueDate, item.totalAmount, item.paidAmount, item.balance, item.status]),
  ]);
}

export function exportRowsCsv(filename, headings, rows) {
  download(filename, [headings, ...rows]);
}

export function exportOutstandingCsv(rows) {
  download('outstanding-dues.csv', [
    ['Resident', 'Resident ID', 'Mobile', 'Property', 'Total Billed', 'Total Paid', 'Outstanding', 'Oldest Due Date', 'Overdue Days', 'Pending Invoices'],
    ...rows.map((item) => [item.residentName, item.residentCode, item.mobile, item.propertyName, item.totalBilled, item.totalPaid, item.outstanding, item.oldestDueDate, item.overdueDays, item.invoiceCount]),
  ]);
}

export const moneyCell = (value) => formatCurrency(value);
