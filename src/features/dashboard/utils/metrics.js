import { endOfMonth, format, parseISO, startOfMonth, subMonths } from 'date-fns';

import { CHART_MONTHS } from '../constants/dashboardConstants';
import { isWithin, toDateKey } from './dateRange';

export function filterByProperty(records, propertyId) {
  if (propertyId === 'all') return records;
  // Records without a property apply to the whole workspace.
  return records.filter((record) => !record.propertyId || record.propertyId === propertyId);
}

export function sumAmounts(records) {
  return records.reduce((total, record) => total + record.amount, 0);
}

export function rate(part, whole) {
  return whole > 0 ? (part / whole) * 100 : 0;
}

export function percentChange(current, previous) {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function getBedStatus(bed, date, stays, bookings) {
  const occupied = stays.some(
    (stay) =>
      stay.bedId === bed.id &&
      stay.checkInDate <= date &&
      (!stay.checkOutDate || stay.checkOutDate > date),
  );
  if (occupied) return 'occupied';

  const reserved = bookings.some(
    (booking) =>
      booking.bedId === bed.id &&
      booking.status === 'Confirmed' &&
      booking.bookingDate <= date &&
      booking.checkInDate > date,
  );
  return reserved ? 'reserved' : 'available';
}

export function getPendingInvoices(dataset, propertyId, date) {
  return filterByProperty(dataset.invoices, propertyId).filter(
    (invoice) => invoice.issueDate <= date && (!invoice.paidDate || invoice.paidDate > date),
  );
}

export function getRevenue(dataset, propertyId, start, end) {
  return sumAmounts(
    filterByProperty(dataset.payments, propertyId).filter(
      (payment) => payment.status === 'Completed' && isWithin(payment.date, start, end),
    ),
  );
}

export function getExpenses(dataset, propertyId, start, end) {
  return sumAmounts(
    filterByProperty(dataset.expenses, propertyId).filter((expense) =>
      isWithin(expense.date, start, end),
    ),
  );
}

/** Inventory, occupancy and receivables as they stood at the end of `date`. */
export function getSnapshot(dataset, propertyId, date) {
  const properties = dataset.properties.filter(
    (property) =>
      property.openedOn <= date && (propertyId === 'all' || property.id === propertyId),
  );
  const openIds = new Set(properties.map((property) => property.id));
  const rooms = dataset.rooms.filter((room) => openIds.has(room.propertyId));
  const beds = dataset.beds.filter((bed) => openIds.has(bed.propertyId));

  const counts = { occupied: 0, reserved: 0, available: 0 };
  const usedRoomIds = new Set();

  beds.forEach((bed) => {
    const status = getBedStatus(bed, date, dataset.stays, dataset.bookings);
    counts[status] += 1;
    if (status !== 'available') usedRoomIds.add(bed.roomId);
  });

  const pending = getPendingInvoices(dataset, propertyId, date);
  const overdue = pending.filter((invoice) => invoice.dueDate < date);

  return {
    totalProperties: properties.length,
    totalRooms: rooms.length,
    totalBeds: beds.length,
    occupiedBeds: counts.occupied,
    reservedBeds: counts.reserved,
    availableBeds: counts.available,
    vacantRooms: rooms.length - usedRoomIds.size,
    // One resident per occupied bed.
    activeResidents: counts.occupied,
    occupancyRate: rate(counts.occupied, beds.length),
    pendingRent: sumAmounts(pending),
    overdueCount: overdue.length,
    overdueAmount: sumAmounts(overdue),
  };
}

/** The `CHART_MONTHS` months ending with the month of `endKey`. */
export function getMonthWindows(endKey) {
  const end = parseISO(endKey);

  return Array.from({ length: CHART_MONTHS }, (_, index) => {
    const month = subMonths(startOfMonth(end), CHART_MONTHS - 1 - index);
    const monthEnd = toDateKey(endOfMonth(month));

    return {
      label: format(month, 'MMM'),
      fullLabel: format(month, 'MMMM yyyy'),
      start: toDateKey(month),
      end: monthEnd < endKey ? monthEnd : endKey,
    };
  });
}
