import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';
import { bookingDemoData } from '../data/bookingDemoData';
import {
  bookingActivityInputSchema,
  bookingDataSchema,
  bookingInputSchema,
  bookingPaymentSchema,
  bookingPaymentInputSchema,
  bookingSchema,
  bookingSettingsSchema,
  reservationInputSchema,
  reservationSchema,
  waitlistInputSchema,
} from '../schemas/bookingSchemas';

const PERSISTED_COLLECTIONS = ['bookings', 'reservations', 'payments', 'activities', 'waitlist', 'settings'];
const ACTIVE_RESERVATION_STATUSES = ['Active', 'Confirmed'];
const ACTIVE_BOOKING_STATUSES = ['Pending', 'Confirmed'];
const ACTOR = 'Property Manager';
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const ok = (data) => ({ ok: true, data });
const fail = (error, issues = []) => ({ ok: false, error, issues });

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return {
    error: result.error.issues[0]?.message ?? 'Invalid data.',
    issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  };
}

function enrichIdentity(input) {
  const resident = useResidentStore.getState().getResidentById(input.residentId);
  if (!resident) return input;
  return {
    ...input,
    residentName: input.residentName ?? resident.fullName ?? resident.name,
    residentPhone: input.residentPhone ?? resident.mobile ?? resident.phone,
  };
}

function normalizeBookingInput(input = {}) {
  return {
    ...input,
    expectedCheckInDate: input.expectedCheckInDate ?? input.checkInDate ?? '',
    expectedCheckOutDate: input.expectedCheckOutDate ?? input.checkOutDate ?? '',
    monthlyRent: input.monthlyRent ?? input.rent ?? input.amount ?? 0,
    bookingAmount: input.bookingAmount ?? input.amount ?? 0,
    additionalCharges: input.additionalCharges ?? 0,
    discount: input.discount ?? 0,
    finalAmount: input.finalAmount ?? Math.max(0, Number(input.bookingAmount ?? input.amount ?? 0) + Number(input.additionalCharges ?? 0) - Number(input.discount ?? 0)),
    amountPaid: input.amountPaid ?? input.paidAmount ?? 0,
    reservationId: input.reservationId ?? '',
  };
}

function normalizeReservationInput(input = {}) {
  return {
    ...input,
    bookingId: input.bookingId ?? '',
    startDate: input.startDate ?? input.createdDate ?? today(),
    expiresAt: input.expiresAt || input.expiryDate || input.expiryAt || addHoursIso(now(), 48),
    expectedCheckInDate: input.expectedCheckInDate ?? input.checkInDate ?? today(),
    reservationAmount: input.reservationAmount ?? input.amount ?? 0,
  };
}

function hierarchyError(bedId, input) {
  if (!bedId) return input.propertyId ? null : 'Property is required.';
  const bed = useRoomManagementStore.getState().getBedById(bedId);
  if (!bed) return 'Bed not found.';
  for (const field of ['propertyId', 'buildingId', 'floorId', 'roomId']) {
    if (input[field] && input[field] !== bed[field]) return 'The selected bed does not belong to this property hierarchy.';
  }
  return null;
}

function nextSequenceId(state, collection, prefix) {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  const maximum = state[collection].reduce((max, item) => {
    const match = pattern.exec(item.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const persistedSequence = prefix === 'BKG'
    ? state.settings?.bookingSequence ?? 26
    : state.settings?.reservationSequence ?? 11;
  let sequence = Math.max(maximum + 1, persistedSequence);
  let candidate = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  while (state[collection].some((item) => item.id === candidate)) {
    sequence += 1;
    candidate = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  }
  return candidate;
}

function activity(input) {
  const normalized = { ...input };
  if (!normalized.residentId) delete normalized.residentId;
  const parsed = bookingActivityInputSchema.parse(normalized);
  return { ...parsed, id: makeId('booking-activity'), at: now(), by: ACTOR };
}

function isActiveReservation(reservation) {
  return ACTIVE_RESERVATION_STATUSES.includes(reservation.status);
}

function addHoursIso(value, hours) {
  const date = new Date(value);
  date.setHours(date.getHours() + Number(hours));
  return date.toISOString();
}

function validPersistedData(persisted) {
  if (!persisted || typeof persisted !== 'object') return bookingDemoData;
  const settingsResult = bookingSettingsSchema.safeParse({
    ...bookingDemoData.settings,
    ...(persisted.settings ?? persisted.bookingSettings ?? {}),
  });
  const candidate = {
    ...bookingDemoData,
    bookings: persisted.bookings ?? persisted.bookingHistory ?? bookingDemoData.bookings,
    reservations: persisted.reservations ?? persisted.reservationHistory ?? bookingDemoData.reservations,
    payments: persisted.payments ?? persisted.bookingPayments ?? bookingDemoData.payments,
    activities: persisted.activities ?? persisted.bookingActivities ?? bookingDemoData.activities,
    waitlist: persisted.waitlist ?? persisted.bookingWaitlist ?? bookingDemoData.waitlist,
    settings: settingsResult.success ? settingsResult.data : bookingDemoData.settings,
  };
  const result = bookingDataSchema.safeParse(candidate);
  return result.success ? result.data : bookingDemoData;
}

function createStoreActions(set, get) {
  const replace = (collection, id, record) => {
    set({ [collection]: get()[collection].map((item) => (item.id === id ? record : item)) });
  };

  const withActivity = (changes, entry) => {
    set({
      ...changes,
      activities: entry ? [activity(entry), ...get().activities] : get().activities,
    });
  };

  const syncResidentReservation = (reservation, mode) => {
    const residents = useResidentStore.getState();
    if (!reservation.residentId) return ok(null);
    const resident = residents.getResidentById(reservation.residentId);
    if (!resident) return fail('Resident not found.');
    if (mode === 'reserve') {
      if (['Blacklisted', 'Inactive'].includes(resident.status)) return fail('This resident is not eligible for a reservation.');
      if (residents.getActiveAllocation(resident.id)) return fail('Resident already has an active allocation.');
      return residents.updateResident(resident.id, {
        status: 'Reserved',
        propertyId: reservation.propertyId,
        buildingId: reservation.buildingId,
        floorId: reservation.floorId,
        roomId: reservation.roomId,
        bedId: reservation.bedId,
        checkInDate: reservation.expectedCheckInDate,
        monthlyRent: reservation.monthlyRent ?? resident.monthlyRent ?? 0,
        bookingAmount: reservation.reservationAmount,
      });
    }
    if (resident.status !== 'Reserved' || resident.bedId !== reservation.bedId) return ok(resident);
    return residents.updateResident(resident.id, {
      status: 'Enquiry',
      propertyId: '',
      buildingId: '',
      floorId: '',
      roomId: '',
      bedId: '',
      checkInDate: '',
    });
  };

  const releaseReservationBed = (reservation) => {
    const bed = useRoomManagementStore.getState().getBedById(reservation.bedId);
    if (!bed || bed.isOccupied || bed.baseStatus !== 'Reserved') return ok(null);
    const remainsReserved = get().reservations.some(
      (item) => item.id !== reservation.id && item.bedId === reservation.bedId && isActiveReservation(item),
    );
    if (remainsReserved) return ok(null);
    return useRoomManagementStore.getState().setBedStatus(reservation.bedId, 'Available');
  };

  const finishReservation = (id, status, reason) => {
    const reservation = get().getReservationById(id);
    if (!reservation) return fail('Reservation not found.');
    if (!isActiveReservation(reservation)) return fail('Only an active reservation can be changed.');
    const timestamp = now();
    const updated = reservationSchema.parse({
      ...reservation,
      status,
      cancelledAt: status === 'Cancelled' ? timestamp : reservation.cancelledAt,
      expiredAt: status === 'Expired' ? timestamp : reservation.expiredAt,
      notes: reason ? `${reservation.notes}${reservation.notes ? ' ' : ''}${reason}`.trim() : reservation.notes,
      updatedAt: timestamp,
    });
    const released = releaseReservationBed(updated);
    if (!released.ok) return released;
    const synced = syncResidentReservation(updated, 'release');
    if (!synced.ok) return synced;
    const bookings = get().bookings.map((booking) =>
      booking.reservationId === updated.id && ACTIVE_BOOKING_STATUSES.includes(booking.status)
        ? bookingSchema.parse({ ...booking, status: status === 'Expired' ? 'Expired' : 'Cancelled', reservationId: '', updatedAt: timestamp })
        : booking,
    );
    withActivity(
      { reservations: get().reservations.map((item) => (item.id === id ? updated : item)), bookings },
      {
        bookingId: updated.bookingId,
        reservationId: updated.id,
        residentId: updated.residentId,
        type: status.toLowerCase(),
        title: `Reservation ${status.toLowerCase()}`,
        description: reason || `${updated.id} was ${status.toLowerCase()}.`,
      },
    );
    return ok(updated);
  };

  return {
    ...bookingDemoData,
    addBooking(input) {
      const parsed = parse(bookingInputSchema, enrichIdentity(normalizeBookingInput(input)));
      if (parsed.error) return fail(parsed.error, parsed.issues);
      if (parsed.data.residentId && !useResidentStore.getState().getResidentById(parsed.data.residentId)) return fail('Resident not found.');
      const hierarchy = hierarchyError(parsed.data.bedId, parsed.data);
      if (hierarchy) return fail(hierarchy);
      if (parsed.data.reservationId && !get().getReservationById(parsed.data.reservationId)) {
        return fail('Reservation not found.');
      }
      const booking = bookingSchema.parse({
        ...parsed.data,
        id: nextSequenceId(get(), 'bookings', 'BKG'),
        createdAt: now(),
        updatedAt: now(),
      });
      withActivity(
        {
          bookings: [booking, ...get().bookings],
          settings: { ...get().settings, bookingSequence: get().settings.bookingSequence + 1 },
        },
        {
          bookingId: booking.id,
          reservationId: booking.reservationId,
          residentId: booking.residentId,
          type: 'created',
          title: 'Booking created',
          description: `${booking.id} was created for ${booking.residentName}.`,
        },
      );
      return ok(booking);
    },
    createBooking(input) {
      return get().addBooking(input);
    },
    updateBooking(id, input) {
      const existing = get().getBookingById(id);
      if (!existing) return fail('Booking not found.');
      const parsed = parse(bookingInputSchema, enrichIdentity(normalizeBookingInput({ ...existing, ...input })));
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const hierarchy = hierarchyError(parsed.data.bedId, parsed.data);
      if (hierarchy) return fail(hierarchy);
      const booking = bookingSchema.parse({ ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now() });
      replace('bookings', id, booking);
      set({ activities: [activity({
        bookingId: id,
        reservationId: booking.reservationId,
        residentId: booking.residentId,
        type: 'updated',
        title: 'Booking updated',
        description: `${id} was updated.`,
      }), ...get().activities] });
      return ok(booking);
    },
    confirmBooking(id) {
      const booking = get().getBookingById(id);
      if (!booking) return fail('Booking not found.');
      if (booking.status !== 'Pending') return fail('Only a pending booking can be confirmed.');
      if (!booking.reservationId) return get().reserveBooking(id);
      const reservation = get().getReservationById(booking.reservationId);
      if (!reservation || !isActiveReservation(reservation)) return fail('A valid reservation is required to confirm this booking.');
      return get().updateReservation(reservation.id, { status: 'Confirmed' });
    },
    markBookingConfirmed(id) {
      return get().confirmBooking(id);
    },
    cancelBooking(id, reason = '') {
      const booking = get().getBookingById(id);
      if (!booking) return fail('Booking not found.');
      if (!ACTIVE_BOOKING_STATUSES.includes(booking.status)) return fail('This booking cannot be cancelled.');
      if (booking.reservationId) {
        const result = get().cancelReservation(booking.reservationId, reason || 'Linked booking cancelled.');
        if (!result.ok) return result;
      }
      return get().updateBooking(id, { status: 'Cancelled', reservationId: '', notes: `${booking.notes}${reason ? ` ${reason}` : ''}`.trim() });
    },
    deleteBooking(id) {
      const booking = get().getBookingById(id);
      if (!booking) return fail('Booking not found.');
      if (get().reservations.some((reservation) => reservation.bookingId === id)) {
        return fail('Cancel and remove linked reservation history before deleting this booking.');
      }
      if (get().payments.some((payment) => payment.bookingId === id && payment.status !== 'Refunded')) {
        return fail('Bookings with payment history cannot be deleted.');
      }
      set({ bookings: get().bookings.filter((item) => item.id !== id) });
      return ok(id);
    },

    createReservation(input) {
      const normalizedInput = normalizeReservationInput(input);
      const enriched = enrichIdentity(normalizedInput);
      const booking = input.bookingId ? get().getBookingById(input.bookingId) : null;
      if (input.bookingId && !booking) return fail('Booking not found.');
      const candidate = {
        startDate: today(),
        expiresAt: addHoursIso(now(), get().settings.reservationExpiryHours),
        expectedCheckInDate: today(),
        reservationAmount: 0,
        ...(booking ?? {}),
        ...enriched,
        status: input.status && ['Active', 'Confirmed'].includes(input.status) ? input.status : 'Active',
        bookingId: booking?.id ?? input.bookingId ?? '',
        bedId: enriched.bedId ?? booking?.bedId ?? '',
      };
      const parsed = parse(reservationInputSchema, candidate);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      if (!parsed.data.bedId) return fail('Bed is required to create a reservation.');
      const hierarchy = hierarchyError(parsed.data.bedId, parsed.data);
      if (hierarchy) return fail(hierarchy);
      if (get().reservations.some(
        (reservation) => reservation.bedId === parsed.data.bedId && isActiveReservation(reservation),
      )) return fail('This bed already has an active reservation.');
      if (get().reservations.some(
        (reservation) => parsed.data.residentId && reservation.residentId === parsed.data.residentId && isActiveReservation(reservation),
      )) return fail('This resident already has an active reservation.');
      const roomState = useRoomManagementStore.getState();
      const bed = roomState.getBedById(parsed.data.bedId);
      if (!bed || bed.isOccupied) return fail('An occupied bed cannot be reserved.');
      if (bed.baseStatus !== 'Available') return fail('Only an available bed can be reserved.');

      const id = nextSequenceId(get(), 'reservations', 'RSV');
      const timestamp = now();
      const reservation = reservationSchema.parse({
        ...parsed.data,
        id,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const reserved = roomState.setBedStatus(reservation.bedId, 'Reserved');
      if (!reserved.ok) return reserved;
      const synced = syncResidentReservation(reservation, 'reserve');
      if (!synced.ok) {
        roomState.setBedStatus(reservation.bedId, 'Available');
        return synced;
      }
      const bookings = booking
        ? get().bookings.map((item) => (
          item.id === booking.id
            ? bookingSchema.parse({ ...item, status: 'Confirmed', reservationId: reservation.id, updatedAt: timestamp })
            : item
        ))
        : get().bookings;
      withActivity(
        {
          reservations: [reservation, ...get().reservations],
          bookings,
          settings: { ...get().settings, reservationSequence: get().settings.reservationSequence + 1 },
        },
        {
          bookingId: reservation.bookingId,
          reservationId: reservation.id,
          residentId: reservation.residentId,
          type: 'reserved',
          title: 'Bed reserved',
          description: `${reservation.bedId} was reserved for ${reservation.residentName}.`,
          details: { expiresAt: reservation.expiresAt },
        },
      );
      return ok(reservation);
    },
    reserveBooking(bookingId, details = {}) {
      const booking = get().getBookingById(bookingId);
      if (!booking) return fail('Booking not found.');
      return get().createReservation({ ...booking, ...details, bookingId });
    },
    reserveBed(input, details = {}) {
      const candidate = typeof input === 'string'
        ? { ...details, bedId: input }
        : input;
      return get().createReservation(candidate);
    },
    addReservation(input) {
      return get().createReservation(input);
    },
    updateReservation(id, input) {
      const existing = get().getReservationById(id);
      if (!existing) return fail('Reservation not found.');
      if (!isActiveReservation(existing)) return fail('Only an active reservation can be updated.');
      const parsed = parse(reservationInputSchema, enrichIdentity(normalizeReservationInput({ ...existing, ...input })));
      if (parsed.error) return fail(parsed.error, parsed.issues);
      if (parsed.data.bedId !== existing.bedId || parsed.data.residentId !== existing.residentId) {
        return fail('Cancel this reservation and create a new one to change the resident or bed.');
      }
      const reservation = reservationSchema.parse({ ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now() });
      replace('reservations', id, reservation);
      return ok(reservation);
    },
    cancelReservation(id, reason = '') {
      return finishReservation(id, 'Cancelled', reason);
    },
    expireReservation(id, reason = 'Reservation expired automatically.') {
      return finishReservation(id, 'Expired', reason);
    },
    checkExpiredReservations(referenceDate = now()) {
      if (!get().settings.autoExpireReservations) return ok([]);
      const cutoff = new Date(referenceDate).getTime();
      const expired = [];
      get().reservations.filter(
        (reservation) => isActiveReservation(reservation) && new Date(reservation.expiresAt).getTime() <= cutoff,
      ).forEach((reservation) => {
        const result = get().expireReservation(reservation.id);
        if (result.ok) expired.push(result.data);
      });
      return ok(expired);
    },
    checkReservationExpiry(referenceDate) {
      return get().checkExpiredReservations(referenceDate);
    },
    processExpiredReservations(referenceDate) {
      return get().checkExpiredReservations(referenceDate);
    },

    convertReservation(id, details = {}) {
      const reservation = get().getReservationById(id);
      if (!reservation) return fail('Reservation not found.');
      if (!isActiveReservation(reservation)) return fail('Only an active reservation can be converted.');
      const booking = reservation.bookingId ? get().getBookingById(reservation.bookingId) : null;
      const residentStore = useResidentStore.getState();
      const residentId = details.residentId ?? reservation.residentId;
      if (!residentId) return fail('Select or create a resident before check-in.');
      const assigned = residentStore.assignBed({
        residentId,
        bedId: reservation.bedId,
        allocationDate: details.allocationDate ?? details.checkInDate ?? today(),
        expectedVacatingDate: details.expectedVacatingDate ?? booking?.expectedCheckOutDate ?? '',
        monthlyRent: details.monthlyRent ?? booking?.monthlyRent ?? reservation.monthlyRent ?? 0,
        securityDeposit: details.securityDeposit ?? booking?.securityDeposit ?? 0,
        notes: details.notes ?? `Converted from reservation ${reservation.id}.`,
      });
      if (!assigned.ok) return assigned;
      const timestamp = now();
      const converted = reservationSchema.parse({
        ...reservation,
        residentId,
        status: 'Converted',
        convertedAt: timestamp,
        updatedAt: timestamp,
      });
      const bookings = booking
        ? get().bookings.map((item) => item.id === booking.id
          ? bookingSchema.parse({
            ...item,
            residentId,
            status: 'Checked In',
            checkInDate: assigned.data.allocationDate,
            updatedAt: timestamp,
          })
          : item)
        : get().bookings;
      withActivity(
        { reservations: get().reservations.map((item) => (item.id === id ? converted : item)), bookings },
        {
          bookingId: reservation.bookingId,
          reservationId: reservation.id,
          residentId,
          type: 'converted',
          title: 'Reservation converted',
          description: `${reservation.id} was checked in through the resident allocation workflow.`,
          details: { allocationId: assigned.data.id },
        },
      );
      return ok({ reservation: converted, booking: booking ? get().getBookingById(booking.id) : null, allocation: assigned.data });
    },
    checkInBooking(bookingId, details = {}) {
      const booking = get().getBookingById(bookingId);
      if (!booking) return fail('Booking not found.');
      if (booking.status === 'Checked In') return fail('Booking is already checked in.');
      if (!ACTIVE_BOOKING_STATUSES.includes(booking.status)) return fail('This booking cannot be checked in.');
      if (booking.reservationId) return get().convertReservation(booking.reservationId, { ...details, residentId: details.residentId ?? booking.residentId });
      if (!booking.bedId) return fail('A bed is required before check-in.');
      const assigned = useResidentStore.getState().assignBed({
        residentId: details.residentId ?? booking.residentId,
        bedId: booking.bedId,
        allocationDate: details.allocationDate ?? details.checkInDate ?? today(),
        expectedVacatingDate: details.expectedVacatingDate ?? booking.expectedCheckOutDate,
        monthlyRent: details.monthlyRent ?? booking.monthlyRent,
        securityDeposit: details.securityDeposit ?? booking.securityDeposit,
        notes: details.notes ?? `Checked in from ${booking.id}.`,
      });
      if (!assigned.ok) return assigned;
      const result = get().updateBooking(bookingId, {
        status: 'Checked In',
        checkInDate: assigned.data.allocationDate,
      });
      return result.ok ? ok({ booking: result.data, allocation: assigned.data }) : result;
    },
    convertBookingToResident(bookingId, details) {
      return get().checkInBooking(bookingId, details);
    },
    convertBooking(bookingId, details) {
      return get().checkInBooking(bookingId, details);
    },
    checkInReservation(reservationId, details) {
      return get().convertReservation(reservationId, details);
    },

    addPayment(input) {
      const parsed = parse(bookingPaymentInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      if (parsed.data.bookingId && !get().getBookingById(parsed.data.bookingId)) return fail('Booking not found.');
      if (parsed.data.reservationId && !get().getReservationById(parsed.data.reservationId)) return fail('Reservation not found.');
      if (parsed.data.residentId && !get().getResidentById(parsed.data.residentId)) return fail('Resident not found.');
      const linkedBooking = parsed.data.bookingId ? get().getBookingById(parsed.data.bookingId) : null;
      if (linkedBooking && parsed.data.type !== 'Refund' && linkedBooking.amountPaid + parsed.data.amount > (linkedBooking.finalAmount ?? linkedBooking.bookingAmount)) {
        return fail('Received amount cannot exceed the booking amount. Use an explicit adjustment flow.');
      }
      const timestamp = now();
      const payment = parsed.data;
      const record = bookingPaymentSchema.parse({
        ...payment,
        id: makeId('booking-payment'),
        paidAt: payment.paidAt ?? (payment.status === 'Paid' ? timestamp : undefined),
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const bookings = parsed.data.bookingId
        ? get().bookings.map((booking) => {
          if (booking.id !== parsed.data.bookingId || record.status !== 'Paid') return booking;
          const amountPaid = booking.amountPaid + record.amount;
          return bookingSchema.parse({
            ...booking,
            amountPaid,
            paymentStatus: amountPaid >= booking.bookingAmount ? 'Paid' : 'Partial',
            updatedAt: timestamp,
          });
        })
        : get().bookings;
      withActivity(
        { payments: [record, ...get().payments], bookings },
        {
          bookingId: record.bookingId,
          reservationId: record.reservationId,
          residentId: record.residentId,
          type: 'payment',
          title: 'Booking payment recorded',
          description: `${record.amount} was recorded by ${record.method}.`,
        },
      );
      return ok(record);
    },
    recordPayment(input) {
      return get().addPayment(input);
    },
    recordReservationPayment(input) {
      return get().addPayment(input);
    },
    refundPayment(id, amount) {
      const payment = get().payments.find((item) => item.id === id);
      if (!payment) return fail('Payment not found.');
      if (payment.status === 'Refunded') return fail('This payment is already refunded.');
      const refundAmount = amount == null ? payment.amount : Number(amount);
      if (!Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > payment.amount) return fail('Invalid refund amount.');
      const timestamp = now();
      const updated = {
        ...payment,
        status: refundAmount === payment.amount ? 'Refunded' : 'Partially Refunded',
        updatedAt: timestamp,
      };
      const bookings = payment.bookingId
        ? get().bookings.map((booking) => {
          if (booking.id !== payment.bookingId) return booking;
          const amountPaid = Math.max(0, booking.amountPaid - refundAmount);
          return bookingSchema.parse({
            ...booking,
            amountPaid,
            paymentStatus: amountPaid <= 0 ? 'Unpaid' : 'Partial',
            updatedAt: timestamp,
          });
        })
        : get().bookings;
      withActivity(
        { payments: get().payments.map((item) => (item.id === id ? updated : item)), bookings },
        {
          bookingId: payment.bookingId,
          reservationId: payment.reservationId,
          residentId: payment.residentId,
          type: 'refunded',
          title: 'Booking payment refunded',
          description: `${refundAmount} was refunded.`,
        },
      );
      return ok(updated);
    },
    addActivity(input) {
      const parsed = parse(bookingActivityInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const record = activity(parsed.data);
      set({ activities: [record, ...get().activities] });
      return ok(record);
    },
    logActivity(input) {
      return get().addActivity(input);
    },

    addToWaitlist(input) {
      const parsed = parse(waitlistInputSchema, enrichIdentity(input));
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const hierarchy = hierarchyError(parsed.data.bedId, parsed.data);
      if (hierarchy) return fail(hierarchy);
      if (get().waitlist.some(
        (item) => item.residentId === parsed.data.residentId && item.roomId === parsed.data.roomId && item.status === 'Waiting',
      )) return fail('This resident is already waiting for this room.');
      const timestamp = now();
      const record = {
        ...parsed.data,
        position: parsed.data.position ?? get().waitlist.filter((item) => item.status === 'Waiting').length + 1,
        id: makeId('waitlist'),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      set({ waitlist: [...get().waitlist, record] });
      return ok(record);
    },
    addWaitlistEntry(input) {
      return get().addToWaitlist(input);
    },
    updateWaitlist(id, input) {
      const existing = get().waitlist.find((item) => item.id === id);
      if (!existing) return fail('Waitlist entry not found.');
      const parsed = parse(waitlistInputSchema, enrichIdentity({ ...existing, ...input }));
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const updated = { ...parsed.data, id, createdAt: existing.createdAt, updatedAt: now() };
      replace('waitlist', id, updated);
      return ok(updated);
    },
    removeFromWaitlist(id, reason = '') {
      const existing = get().waitlist.find((item) => item.id === id);
      if (!existing) return fail('Waitlist entry not found.');
      const updated = {
        ...existing,
        status: 'Cancelled',
        notes: `${existing.notes}${reason ? ` ${reason}` : ''}`.trim(),
        updatedAt: now(),
      };
      replace('waitlist', id, updated);
      return ok(updated);
    },
    promoteWaitlist(id, details = {}) {
      const entry = get().waitlist.find((item) => item.id === id);
      if (!entry) return fail('Waitlist entry not found.');
      if (!['Waiting', 'Contacted', 'Bed Available'].includes(entry.status)) return fail('Only an eligible waitlist entry can be promoted.');
      const booking = get().addBooking({
        ...entry,
        bookingDate: today(),
        expectedCheckInDate: entry.preferredCheckInDate,
        monthlyRent: details.monthlyRent ?? 0,
        securityDeposit: details.securityDeposit ?? 0,
        bookingAmount: details.bookingAmount ?? 0,
        amountPaid: 0,
        status: 'Pending',
        source: 'Other',
        ...details,
      });
      if (!booking.ok) return booking;
      replace('waitlist', id, { ...entry, bookingId: booking.data.id, status: 'Converted', updatedAt: now() });
      return ok({ waitlist: get().waitlist.find((item) => item.id === id), booking: booking.data });
    },
    updateSettings(input) {
      const parsed = parse(bookingSettingsSchema, { ...get().settings, ...input });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      set({ settings: parsed.data });
      return ok(parsed.data);
    },
    getBookingById(id) {
      return get().bookings.find((item) => item.id === id) ?? null;
    },
    getReservationById(id) {
      return get().reservations.find((item) => item.id === id) ?? null;
    },
    getResidentById(id) {
      return useResidentStore.getState().getResidentById(id);
    },
    getBookingsForResident(residentId) {
      return get().bookings.filter((booking) => booking.residentId === residentId);
    },
    getReservationsForResident(residentId) {
      return get().reservations.filter((reservation) => reservation.residentId === residentId);
    },
    getActiveReservationForBed(bedId) {
      return get().reservations.find(
        (reservation) => reservation.bedId === bedId && isActiveReservation(reservation),
      ) ?? null;
    },
    getActiveReservationForResident(residentId) {
      return get().reservations.find(
        (reservation) => reservation.residentId === residentId && isActiveReservation(reservation),
      ) ?? null;
    },
    getWaitlistForProperty(propertyId) {
      return get().waitlist
        .filter((entry) => entry.propertyId === propertyId)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    },
    refresh() {
      return get().checkExpiredReservations();
    },
    resetBookingData() {
      set(bookingDemoData);
      return ok(bookingDemoData);
    },
  };
}

export const useBookingStore = create(
  persist(createStoreActions, {
    name: 'pg-hostel:bookings-store',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => Object.fromEntries(PERSISTED_COLLECTIONS.map((collection) => [collection, state[collection]])),
    version: 1,
    migrate: (persisted) => validPersistedData(persisted),
    merge: (persisted, current) => ({ ...current, ...validPersistedData(persisted) }),
  }),
);

export const bookingStore = useBookingStore;
export default useBookingStore;
