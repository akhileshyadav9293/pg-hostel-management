import { addDays, addMonths, format, parseISO, startOfMonth } from 'date-fns';

import {
  AGREEMENT_EXPIRY_DAYS,
  AGREEMENT_TERM_MONTHS,
  CHART_COLORS,
  UPCOMING_CHECKOUT_DAYS,
} from '../constants/dashboardConstants';
import { isWithin, previousMonthDate, resolveDateRange, toDateKey } from './dateRange';
import { formatCurrency, formatNumber, formatPercent } from './formatters';
import {
  filterByProperty,
  getExpenses,
  getMonthWindows,
  getPendingInvoices,
  getRevenue,
  getSnapshot,
  percentChange,
  rate,
  sumAmounts,
} from './metrics';

const SNAPSHOT_CARDS = [
  { id: 'totalProperties', title: 'Total Properties' },
  { id: 'totalRooms', title: 'Total Rooms' },
  { id: 'totalBeds', title: 'Total Beds' },
  { id: 'activeResidents', title: 'Active Residents' },
  { id: 'occupiedBeds', title: 'Occupied Beds' },
  { id: 'availableBeds', title: 'Available Beds', higherIsBetter: false },
];

function createStat({ id, title, current, previous, series, comparisonLabel, higherIsBetter = true, format: formatValue = formatNumber }) {
  const change = percentChange(current, previous);
  const direction = current === previous ? 'flat' : current > previous ? 'up' : 'down';
  let tone = 'neutral';
  if (direction !== 'flat') {
    tone = (direction === 'up') === higherIsBetter ? 'positive' : 'negative';
  }

  return {
    id,
    title,
    value: formatValue(current),
    rawValue: current,
    change,
    changeText: change === null ? 'New' : formatPercent(Math.abs(change)),
    direction,
    tone,
    series,
    comparisonLabel,
  };
}

function buildPrimaryStats(dataset, propertyId, range, windows, snapshot) {
  const previous = getSnapshot(dataset, propertyId, range.previousEnd);
  const history = windows.map((month) => getSnapshot(dataset, propertyId, month.end));

  const snapshotStat = (card) =>
    createStat({
      ...card,
      current: snapshot[card.id],
      previous: previous[card.id],
      series: history.map((item) => item[card.id]),
      comparisonLabel: range.comparisonLabel,
      format: card.format,
    });

  const monthStart = toDateKey(startOfMonth(parseISO(range.end)));
  const previousEnd = previousMonthDate(range.end);
  const revenue = createStat({
    id: 'monthlyRevenue',
    title: 'Monthly Revenue',
    current: getRevenue(dataset, propertyId, monthStart, range.end),
    previous: getRevenue(dataset, propertyId, toDateKey(startOfMonth(parseISO(previousEnd))), previousEnd),
    series: windows.map((month) => getRevenue(dataset, propertyId, month.start, month.end)),
    comparisonLabel: 'vs prior month to date',
    format: formatCurrency,
  });

  return [
    ...SNAPSHOT_CARDS.map(snapshotStat),
    revenue,
    snapshotStat({ id: 'pendingRent', title: 'Pending Rent', higherIsBetter: false, format: formatCurrency }),
  ];
}

function buildSecondaryStats(dataset, propertyId, range, snapshot) {
  const monthStart = toDateKey(startOfMonth(parseISO(range.end)));
  const monthLabel = format(parseISO(range.end), 'MMM yyyy');
  const revenue = getRevenue(dataset, propertyId, monthStart, range.end);
  const expenses = getExpenses(dataset, propertyId, monthStart, range.end);
  const stays = filterByProperty(dataset.stays, propertyId);
  const today = dataset.referenceDate;

  const stat = (id, title, rawValue, hint, formatValue = formatNumber) => ({
    id,
    title,
    rawValue,
    value: formatValue(rawValue),
    hint,
  });

  return [
    stat('occupancyRate', 'Occupancy Rate', Number(snapshot.occupancyRate.toFixed(1)), `${snapshot.occupiedBeds} of ${snapshot.totalBeds} beds`, formatPercent),
    stat('reservedBeds', 'Reserved Beds', snapshot.reservedBeds, 'Confirmed, not moved in'),
    stat('vacantRooms', 'Vacant Rooms', snapshot.vacantRooms, `of ${snapshot.totalRooms} rooms`),
    stat('overduePayments', 'Overdue Payments', snapshot.overdueCount, `${formatCurrency(snapshot.overdueAmount)} overdue`),
    stat('checkIns', "Today's Check-ins", stays.filter((stay) => stay.checkInDate === today).length, 'Scheduled for today'),
    stat('checkOuts', "Today's Check-outs", stays.filter((stay) => stay.checkOutDate === today).length, 'Scheduled for today'),
    stat('monthlyExpenses', 'Monthly Expenses', expenses, monthLabel, formatCurrency),
    stat('netOperatingIncome', 'Net Operating Income', revenue - expenses, `Revenue − expenses, ${monthLabel}`, formatCurrency),
  ];
}

function buildMonthlySeries(dataset, propertyId, windows) {
  const invoices = filterByProperty(dataset.invoices, propertyId);

  return windows.map((month) => ({
    month: month.label,
    fullLabel: month.fullLabel,
    revenue: getRevenue(dataset, propertyId, month.start, month.end),
    billed: sumAmounts(invoices.filter((invoice) => isWithin(invoice.issueDate, month.start, month.end))),
    expenses: getExpenses(dataset, propertyId, month.start, month.end),
  }));
}

function buildPropertyPerformance(dataset, propertyId, date) {
  return filterByProperty(
    dataset.properties.map((property) => ({ ...property, propertyId: property.id })),
    propertyId,
  )
    .filter((property) => property.openedOn <= date)
    .map((property) => {
      const snapshot = getSnapshot(dataset, property.id, date);
      return {
        id: property.id,
        name: property.name,
        city: property.city,
        totalBeds: snapshot.totalBeds,
        occupiedBeds: snapshot.occupiedBeds,
        occupancy: rate(snapshot.occupiedBeds, snapshot.totalBeds),
      };
    })
    .sort((a, b) => b.occupancy - a.occupancy);
}

function getAgreementExpiry(stay, todayKey) {
  let term = AGREEMENT_TERM_MONTHS;
  let expiry = toDateKey(addMonths(parseISO(stay.checkInDate), term));
  // Agreements auto-renew for another term once they lapse.
  while (expiry < todayKey) {
    term += AGREEMENT_TERM_MONTHS;
    expiry = toDateKey(addMonths(parseISO(stay.checkInDate), term));
  }
  return expiry;
}

export function buildDashboardView(dataset, filters) {
  const { propertyId } = filters;
  const today = dataset.referenceDate;
  const range = resolveDateRange(filters, today, dataset.historyStart);
  const windows = getMonthWindows(range.end);
  const snapshot = getSnapshot(dataset, propertyId, range.end);

  const propertyNames = Object.fromEntries(dataset.properties.map(({ id, name }) => [id, name]));
  const withPropertyName = (record) => ({ ...record, property: propertyNames[record.propertyId] });
  const scoped = (records) => filterByProperty(records, propertyId);
  const inRange = (key) => (record) => isWithin(record[key], range.start, range.end);
  const newestFirst = (key) => (a, b) => String(b[key]).localeCompare(String(a[key]));

  const stays = scoped(dataset.stays);
  const openInvoicesToday = getPendingInvoices(dataset, propertyId, today);
  const checkOutHorizon = toDateKey(addDays(parseISO(today), UPCOMING_CHECKOUT_DAYS));
  const expiryHorizon = toDateKey(addDays(parseISO(today), AGREEMENT_EXPIRY_DAYS));

  const monthlySeries = buildMonthlySeries(dataset, propertyId, windows);

  return {
    range,
    propertyName: propertyNames[propertyId] ?? 'All Properties',
    generatedAt: dataset.generatedAt,
    primaryStats: buildPrimaryStats(dataset, propertyId, range, windows, snapshot),
    secondaryStats: buildSecondaryStats(dataset, propertyId, range, snapshot),
    monthlySeries,
    periodTotals: {
      revenue: getRevenue(dataset, propertyId, range.start, range.end),
      expenses: getExpenses(dataset, propertyId, range.start, range.end),
    },
    occupancy: {
      rate: snapshot.occupancyRate,
      total: snapshot.totalBeds,
      segments: [
        { name: 'Occupied', value: snapshot.occupiedBeds, fill: CHART_COLORS.primary },
        { name: 'Reserved', value: snapshot.reservedBeds, fill: CHART_COLORS.reserved },
        { name: 'Available', value: snapshot.availableBeds, fill: CHART_COLORS.available },
      ],
    },
    propertyPerformance: buildPropertyPerformance(dataset, propertyId, range.end),
    bookings: scoped(dataset.bookings).filter(inRange('bookingDate')).map(withPropertyName).sort(newestFirst('id')),
    checkIns: stays
      .filter(inRange('checkInDate'))
      .map((stay) =>
        withPropertyName({
          ...stay,
          // Same-day arrivals still need their documents verified.
          status: stay.checkInDate === today ? 'Pending' : 'Completed',
        }),
      )
      .sort(newestFirst('checkInDate')),
    checkOuts: stays
      .filter((stay) => stay.checkOutDate && isWithin(stay.checkOutDate, today, checkOutHorizon))
      .map((stay) =>
        withPropertyName({
          ...stay,
          dues: sumAmounts(openInvoicesToday.filter((invoice) => invoice.stayId === stay.id)),
        }),
      )
      .sort((a, b) => a.checkOutDate.localeCompare(b.checkOutDate)),
    payments: scoped(dataset.payments).filter(inRange('date')).map(withPropertyName).sort(newestFirst('id')),
    pendingRent: getPendingInvoices(dataset, propertyId, range.end)
      .map((invoice) => {
        const pendingDays = Math.max(
          0,
          Math.round((parseISO(range.end) - parseISO(invoice.dueDate)) / 86_400_000),
        );
        return withPropertyName({
          ...invoice,
          pendingDays,
          status: invoice.dueDate < range.end ? 'Overdue' : 'Pending',
        });
      })
      .sort((a, b) => b.pendingDays - a.pendingDays),
    activities: scoped(dataset.activities)
      .filter(inRange('date'))
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 6),
    complaints: scoped(dataset.complaints).filter(inRange('date')).map(withPropertyName).slice(0, 5),
    agreementExpiries: stays
      .filter((stay) => !stay.checkOutDate && stay.checkInDate <= today)
      .map((stay) => withPropertyName({ ...stay, expiryDate: getAgreementExpiry(stay, today) }))
      .filter((stay) => stay.expiryDate <= expiryHorizon)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
      .slice(0, 5),
    notifications: scoped(dataset.notifications),
  };
}
