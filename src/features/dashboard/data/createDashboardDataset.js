import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns';

import { HISTORY_MONTHS } from '../constants/dashboardConstants';
import { toDateKey } from '../utils/dateRange';
import {
  complaintSeeds,
  extraBookingDaysAgo,
  firstNames,
  lastNames,
  monthlyRentBySharing,
  notificationSeeds,
  propertySeeds,
  sharingPattern,
} from './dashboardSeed';

const BED_LABELS = ['A', 'B', 'C'];

// Seeded generator so every build of the dataset produces the same records.
function createRandom(seed) {
  let state = seed;

  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
  };
}

function residentName(index) {
  return `${firstNames[index % firstNames.length]} ${lastNames[index % lastNames.length]}`;
}

function buildInventory(today) {
  const rooms = [];
  const beds = [];

  const properties = propertySeeds.map((seed) => {
    for (let index = 0; index < seed.roomCount; index += 1) {
      const roomNumber = `${Math.floor(index / 4) + 1}0${(index % 4) + 1}`;
      const sharing = sharingPattern[index % sharingPattern.length];
      const room = { id: `${seed.id}-${roomNumber}`, propertyId: seed.id, number: roomNumber, sharing };
      rooms.push(room);

      BED_LABELS.slice(0, sharing).forEach((label) => {
        beds.push({
          id: `${room.id}-${label}`,
          roomId: room.id,
          roomNumber,
          label,
          propertyId: seed.id,
          rent: monthlyRentBySharing[sharing],
        });
      });
    }

    return { ...seed, openedOn: toDateKey(subDays(today, seed.openedDaysAgo)) };
  });

  return { properties, rooms, beds };
}

// Stay offsets are days relative to today; negative values are in the past.
function scriptedStays(bedIndex) {
  const script = {
    0: [{ from: -200, to: -3 }, { from: 0 }],
    1: [{ from: -240, to: 0 }],
    2: [{ from: -105, to: 3 }],
    3: [{ from: -2 }],
    4: [{ from: -400, to: -45 }, { from: 6 }],
    5: [{ from: -95, to: 12 }],
    6: [{ from: -90, to: 22 }],
    7: [{ from: -320 }],
    8: [{ from: -290 }],
  };
  return script[bedIndex];
}

function randomStays(random) {
  const roll = random.next();

  if (roll < 0.52) return [{ from: -random.int(120, 400) }];
  if (roll < 0.66) {
    const vacatedAgo = random.int(20, 150);
    return [
      { from: -random.int(220, 420), to: -vacatedAgo },
      { from: -vacatedAgo + random.int(1, 12) },
    ];
  }
  if (roll < 0.86) return [{ from: -random.int(5, 165) }];
  if (roll < 0.9) return [{ from: -random.int(120, 360), to: -random.int(1, 40) }];
  if (roll < 0.94) return [{ from: random.int(2, 18) }];
  if (roll < 0.97) return [{ from: -random.int(100, 300), to: random.int(5, 28) }];
  return [];
}

function buildStays({ properties, beds }, today, random) {
  const stays = [];

  properties.forEach((property) => {
    const propertyBeds = beds.filter((bed) => bed.propertyId === property.id);
    // The last room of each property stays vacant.
    const vacantRoomId = propertyBeds.at(-1).roomId;

    propertyBeds.forEach((bed, bedIndex) => {
      if (bed.roomId === vacantRoomId) return;

      const plan = scriptedStays(bedIndex) ?? randomStays(random);

      plan.forEach((entry) => {
        const earliest = -property.openedDaysAgo + random.int(0, 25);
        const from = Math.max(entry.from, earliest);
        if (entry.to !== undefined && entry.to <= from) return;

        stays.push({
          id: `stay-${stays.length + 1}`,
          residentName: residentName(stays.length),
          propertyId: property.id,
          bedId: bed.id,
          bedLabel: bed.label,
          roomNumber: bed.roomNumber,
          rent: bed.rent,
          bedIndex,
          from,
          checkInDate: toDateKey(addDays(today, from)),
          checkOutDate: entry.to === undefined ? null : toDateKey(addDays(today, entry.to)),
        });
      });
    });
  });

  return stays;
}

function buildBookings({ rooms, properties }, stays, today, random) {
  const bookings = stays
    .filter((stay) => stay.from >= -200)
    .map((stay) => {
      const leadDays = random.int(1, 12);
      const bookedOffset = stay.from > 0 ? -random.int(0, 6) : stay.from - leadDays;

      return {
        residentName: stay.residentName,
        propertyId: stay.propertyId,
        roomNumber: stay.roomNumber,
        bedId: stay.bedId,
        bookingDate: toDateKey(addDays(today, bookedOffset)),
        checkInDate: stay.checkInDate,
        amount: stay.rent,
        status: 'Confirmed',
      };
    });

  // Enquiries that never occupied a bed: still pending or cancelled.
  extraBookingDaysAgo.forEach((daysAgo, index) => {
    const openProperties = properties.filter((property) => property.openedDaysAgo > daysAgo);
    const property = openProperties[index % openProperties.length];
    const propertyRooms = rooms.filter((room) => room.propertyId === property.id);
    const room = propertyRooms[random.int(0, propertyRooms.length - 1)];
    const bookingDate = subDays(today, daysAgo);

    bookings.push({
      residentName: residentName(stays.length + index),
      propertyId: property.id,
      roomNumber: room.number,
      bedId: null,
      bookingDate: toDateKey(bookingDate),
      checkInDate: toDateKey(addDays(bookingDate, random.int(3, 20))),
      amount: monthlyRentBySharing[room.sharing],
      status: daysAgo < 15 && index % 3 !== 2 ? 'Pending' : 'Cancelled',
    });
  });

  return bookings
    .sort((a, b) => a.bookingDate.localeCompare(b.bookingDate))
    .map((booking, index) => ({ id: `BK-${1001 + index}`, ...booking }));
}

function pickPaymentDate({ stay, monthsAgo, issueDate, dueDate, today, random }) {
  const roll = random.next();
  const isCurrentMonth = monthsAgo === 0;

  if (isCurrentMonth && stay.bedIndex === 2) return null;
  if (isCurrentMonth && stay.bedIndex === 6) return today;

  if (issueDate === stay.checkInDate && roll < 0.85) return issueDate;

  // Most pay around the due date, some a little late, a few only the following month.
  let delay;
  if (roll < 0.84) delay = random.int(-3, 2);
  else if (roll < 0.93) delay = random.int(3, 18);
  else if (!isCurrentMonth) delay = random.int(25, 45);
  else return null;

  const paidDate = toDateKey(addDays(parseISO(dueDate), delay));
  if (paidDate < issueDate) return issueDate;
  return paidDate > today ? null : paidDate;
}

function buildInvoices(stays, today, random) {
  const todayKey = toDateKey(today);
  const invoices = [];

  for (let monthsAgo = HISTORY_MONTHS - 1; monthsAgo >= 0; monthsAgo -= 1) {
    const monthStart = startOfMonth(subMonths(today, monthsAgo));
    const startKey = toDateKey(monthStart);
    const endKey = toDateKey(endOfMonth(monthStart));

    stays.forEach((stay) => {
      const occupiesMonth =
        stay.checkInDate <= endKey &&
        stay.checkInDate <= todayKey &&
        (!stay.checkOutDate || stay.checkOutDate > startKey);
      if (!occupiesMonth) return;

      const issueDate = stay.checkInDate > startKey ? stay.checkInDate : startKey;
      const fifth = toDateKey(addDays(monthStart, 4));
      const afterCheckIn = toDateKey(addDays(parseISO(stay.checkInDate), 3));
      const dueDate = afterCheckIn > fifth ? afterCheckIn : fifth;

      invoices.push({
        id: `INV-${invoices.length + 1}`,
        stayId: stay.id,
        residentName: stay.residentName,
        propertyId: stay.propertyId,
        roomNumber: stay.roomNumber,
        amount: stay.rent,
        issueDate,
        dueDate,
        paidDate: pickPaymentDate({ stay, monthsAgo, issueDate, dueDate, today: todayKey, random }),
      });
    });
  }

  return invoices;
}

function buildPayments(invoices, today, random) {
  const pickMethod = () => {
    const roll = random.next();
    if (roll < 0.64) return 'UPI';
    return roll < 0.86 ? 'Bank Transfer' : 'Cash';
  };

  const completed = invoices
    .filter((invoice) => invoice.paidDate)
    .map((invoice) => ({
      residentName: invoice.residentName,
      propertyId: invoice.propertyId,
      date: invoice.paidDate,
      method: pickMethod(),
      amount: invoice.amount,
      status: 'Completed',
    }));

  // Unsettled attempts against open invoices; they do not count as revenue.
  const attempts = invoices
    .filter((invoice) => !invoice.paidDate)
    .slice(-7)
    .map((invoice, index) => {
      const attemptedOn = toDateKey(subDays(today, index));
      return {
        residentName: invoice.residentName,
        propertyId: invoice.propertyId,
        date: attemptedOn > invoice.issueDate ? attemptedOn : invoice.issueDate,
        method: index % 3 === 2 ? 'Bank Transfer' : 'UPI',
        amount: invoice.amount,
        status: index % 2 === 0 ? 'Pending' : 'Failed',
      };
    });

  return [...completed, ...attempts]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((payment, index) => ({ id: `TXN-${10001 + index}`, ...payment }));
}

function buildExpenses({ properties, beds }, today, random) {
  const todayKey = toDateKey(today);
  const expenses = [];
  const vary = (value) => Math.round(value * (0.9 + random.next() * 0.2));

  properties.forEach((property) => {
    const bedCount = beds.filter((bed) => bed.propertyId === property.id).length;

    for (let monthsAgo = HISTORY_MONTHS - 1; monthsAgo >= 0; monthsAgo -= 1) {
      const monthStart = startOfMonth(subMonths(today, monthsAgo));
      const items = [
        [1, 'Staff salaries', bedCount * 1150],
        [5, 'Building lease', bedCount * 1500],
        [5, 'Internet', 3500 + bedCount * 40],
        [8, 'Electricity', vary(bedCount * 780)],
        [8, 'Water', vary(bedCount * 180)],
        [3, 'Groceries', vary(bedCount * 500)],
        [10, 'Groceries', vary(bedCount * 500)],
        [17, 'Groceries', vary(bedCount * 500)],
        [24, 'Groceries', vary(bedCount * 500)],
        [random.int(2, 14), 'Maintenance', vary(bedCount * 250)],
        [random.int(15, 27), 'Maintenance', vary(bedCount * 200)],
      ];

      items.forEach(([day, category, amount]) => {
        const date = toDateKey(addDays(monthStart, day - 1));
        if (date > todayKey || date < property.openedOn) return;
        expenses.push({ propertyId: property.id, category, amount, date });
      });
    }
  });

  return expenses;
}

function buildActivities({ bookings, payments, stays }, now) {
  const todayKey = toDateKey(now);
  const activities = [];

  const add = (type, propertyId, date, title, description) => {
    if (date > todayKey) return;
    const slot = activities.length;
    const at = parseISO(date);
    at.setHours(9 + (slot % 11), (slot * 17) % 60);

    // Events dated today must never appear to be in the future.
    const latest = now.getTime() - (4 + (slot % 90)) * 60_000;
    const timestamp =
      at.getTime() > latest ? Math.max(startOfDay(now).getTime(), latest) : at.getTime();

    activities.push({ id: `act-${slot + 1}`, type, propertyId, date, timestamp, title, description });
  };

  payments
    .filter((payment) => payment.status === 'Completed')
    .forEach((p) => add('payment', p.propertyId, p.date, 'Payment received', `${p.residentName} paid via ${p.method}`));
  stays.forEach((stay) => {
    const place = `Room ${stay.roomNumber}, bed ${stay.bedLabel}`;
    add('checkIn', stay.propertyId, stay.checkInDate, 'Resident checked in', `${stay.residentName} · ${place}`);
    if (stay.checkOutDate) {
      add('checkOut', stay.propertyId, stay.checkOutDate, 'Resident checked out', `${stay.residentName} · ${place}`);
    }
  });
  bookings.forEach((b) => add('booking', b.propertyId, b.bookingDate, `Booking ${b.status.toLowerCase()}`, `${b.id} · ${b.residentName}`));

  return activities;
}

/**
 * Builds a fresh copy of the demo dataset relative to `now`. The seed definitions
 * are only read, so refreshing never changes the original data.
 */
export function createDashboardDataset(now = new Date()) {
  const today = startOfDay(now);
  const random = createRandom(2024);

  const inventory = buildInventory(today);
  const stays = buildStays(inventory, today, random);
  const bookings = buildBookings(inventory, stays, today, random);
  const invoices = buildInvoices(stays, today, random);
  const payments = buildPayments(invoices, today, random);
  const expenses = buildExpenses(inventory, today, random);

  const complaints = complaintSeeds.map((complaint, index) => {
    const createdAt = now.getTime() - complaint.hoursAgo * 3_600_000;
    return { ...complaint, id: `CMP-${201 + index}`, createdAt, date: toDateKey(createdAt) };
  });

  const notifications = notificationSeeds.map((notification, index) => ({
    ...notification,
    id: `NTF-${index + 1}`,
    timestamp: now.getTime() - notification.minutesAgo * 60_000,
  }));

  return {
    referenceDate: toDateKey(today),
    generatedAt: now.getTime(),
    historyStart: format(startOfMonth(addMonths(today, -(HISTORY_MONTHS - 1))), 'yyyy-MM-dd'),
    ...inventory,
    stays,
    bookings,
    invoices,
    payments,
    expenses,
    complaints,
    notifications,
    activities: buildActivities({ bookings, payments, stays }, now),
  };
}
