import { formatDate } from '@/utils/date';

function escapeCell(value) {
  let text = String(value ?? '');

  // Stop spreadsheet apps from evaluating text cells as formulas.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(rows) {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

function section(title, headers, rows) {
  return [[], [title], headers, ...(rows.length ? rows : [['No records for this selection']])];
}

export function buildReportRows(view) {
  return [
    ['PG & Hostel Dashboard Report'],
    ['Property', view.propertyName],
    ['Period', view.range.label],
    ...section(
      'Key statistics',
      ['Metric', 'Value', 'Change %', 'Comparison'],
      view.primaryStats.map((stat) => [
        stat.title,
        stat.rawValue,
        stat.change === null ? 'New' : Number(stat.change.toFixed(1)),
        stat.comparisonLabel,
      ]),
    ),
    ...section(
      'Operational summary',
      ['Metric', 'Value', 'Details'],
      view.secondaryStats.map((stat) => [stat.title, stat.rawValue, stat.hint]),
    ),
    ...section(
      'Monthly revenue and expenses',
      ['Month', 'Revenue (INR)', 'Rent billed (INR)', 'Expenses (INR)'],
      view.monthlySeries.map((item) => [item.fullLabel, item.revenue, item.billed, item.expenses]),
    ),
    ...section(
      'Property performance',
      ['Property', 'Total beds', 'Occupied beds', 'Occupancy %'],
      view.propertyPerformance.map((item) => [
        item.name,
        item.totalBeds,
        item.occupiedBeds,
        Number(item.occupancy.toFixed(1)),
      ]),
    ),
    ...section(
      'Bookings',
      ['Booking ID', 'Resident', 'Property', 'Room', 'Booking date', 'Check-in date', 'Amount (INR)', 'Status'],
      view.bookings.map((item) => [
        item.id,
        item.residentName,
        item.property,
        item.roomNumber,
        formatDate(item.bookingDate),
        formatDate(item.checkInDate),
        item.amount,
        item.status,
      ]),
    ),
    ...section(
      'Payments',
      ['Transaction ID', 'Resident', 'Property', 'Payment date', 'Method', 'Amount (INR)', 'Status'],
      view.payments.map((item) => [
        item.id,
        item.residentName,
        item.property,
        formatDate(item.date),
        item.method,
        item.amount,
        item.status,
      ]),
    ),
    ...section(
      'Pending rent',
      ['Resident', 'Property', 'Room', 'Rent (INR)', 'Due date', 'Pending days', 'Status'],
      view.pendingRent.map((item) => [
        item.residentName,
        item.property,
        item.roomNumber,
        item.amount,
        formatDate(item.dueDate),
        item.pendingDays,
        item.status,
      ]),
    ),
  ];
}

export function downloadReport(view) {
  // The BOM keeps ₹ and en dashes intact when the file is opened in Excel.
  const blob = new Blob([`\uFEFF${toCsv(buildReportRows(view))}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const fileName = `dashboard-report-${view.range.start}-to-${view.range.end}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);

  return fileName;
}
