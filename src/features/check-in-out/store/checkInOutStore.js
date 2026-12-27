import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useBookingStore } from '@/features/bookings/store/bookingStore';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';
import { checkInOutDemoData } from '../data/checkInOutDemoData';
import {
  checkInInputSchema,
  checkInOutActivityInputSchema,
  checkInOutDataSchema,
  checkInOutSettingsSchema,
  checkInInventoryInputSchema,
  checkInInventorySchema,
  checkInSchema,
  checkOutInputSchema,
  checkOutSchema,
  inspectionInputSchema,
  inspectionSchema,
  inventoryReturnInputSchema,
  inventoryReturnSchema,
  keyHandoverInputSchema,
  keyHandoverSchema,
  meterReadingInputSchema,
  meterReadingSchema,
} from '../schemas/checkInOutSchemas';

const PERSISTED_COLLECTIONS = [
  'checkIns',
  'checkOuts',
  'inspections',
  'inventoryReturns',
  'checkInInventory',
  'keyHandovers',
  'meterReadings',
  'activities',
  'settings',
];
const ACTOR = 'Property Manager';
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const ok = (data) => ({ ok: true, data });
const fail = (error, issues = []) => ({ ok: false, error, issues });

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    return {
      error: result.error.issues[0]?.message ?? 'Invalid data.',
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }
  return { data: result.data };
}

function validPersistedData(persisted) {
  if (!persisted || typeof persisted !== 'object') return checkInOutDemoData;
  const candidate = {
    ...checkInOutDemoData,
    ...persisted,
    settings: { ...checkInOutDemoData.settings, ...(persisted.settings ?? {}) },
  };
  const result = checkInOutDataSchema.safeParse(candidate);
  return result.success ? result.data : checkInOutDemoData;
}

function hierarchyError(input) {
  const rooms = useRoomManagementStore.getState();
  const bed = rooms.getBedById(input.bedId);
  if (!bed) return 'Bed not found.';
  for (const field of ['propertyId', 'buildingId', 'floorId', 'roomId']) {
    if (input[field] != null && input[field] !== bed[field]) {
      return 'The bed does not belong to the selected property hierarchy.';
    }
  }
  return null;
}

function identityError(input) {
  const resident = useResidentStore.getState().getResidentById(input.residentId);
  if (!resident) return 'Resident not found.';
  if (input.residentName && resident.fullName !== input.residentName) return 'Resident identity does not match the resident profile.';
  return null;
}

function parentMatches(parent, input) {
  return !['residentId', 'propertyId', 'buildingId', 'floorId', 'roomId', 'bedId'].some(
    (field) => parent[field] && input[field] && parent[field] !== input[field],
  );
}

function nextSequenceId(state, collection, prefix, sequenceKey) {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  const maximum = state[collection].reduce((max, item) => {
    const match = pattern.exec(item.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  let sequence = Math.max(maximum + 1, Number(state.settings[sequenceKey]) || 1);
  let candidate = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  while (state[collection].some((item) => item.id === candidate)) {
    sequence += 1;
    candidate = `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
  }
  return { id: candidate, sequence: sequence + 1 };
}

function createStoreActions(set, get) {
  const replace = (collection, id, record) => {
    set({ [collection]: get()[collection].map((item) => (item.id === id ? record : item)) });
  };

  const activity = (input) => {
    const parsed = checkInOutActivityInputSchema.parse(input);
    const maximum = get().activities.reduce((max, item) => {
      const match = /^workflow-activity-(\d+)$/.exec(item.id);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    return { ...parsed, id: `workflow-activity-${maximum + 1}`, at: now(), by: ACTOR };
  };

  const log = (input) => {
    set({ activities: [activity(input), ...get().activities] });
  };

  const addRecord = ({ collection, inputSchema, recordSchema, prefix, sequenceKey, input, validate, entry }) => {
    const parsed = parse(inputSchema, input);
    if (parsed.error) return fail(parsed.error, parsed.issues);
    const identity = identityError(parsed.data);
    if (identity) return fail(identity);
    const hierarchy = hierarchyError(parsed.data);
    if (hierarchy) return fail(hierarchy);
    const validation = validate?.(get(), parsed.data);
    if (validation) return fail(validation.error, validation.issues);
    const next = nextSequenceId(get(), collection, prefix, sequenceKey);
    const timestamp = now();
    const record = recordSchema.parse({
      ...parsed.data,
      id: next.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    set({
      [collection]: [record, ...get()[collection]],
      settings: { ...get().settings, [sequenceKey]: next.sequence },
    });
    if (entry) log(entry(record));
    return ok(record);
  };

  const updateRecord = ({ collection, recordSchema, id, input, validate }) => {
    const existing = get()[collection].find((item) => item.id === id);
    if (!existing) return fail('Record not found.');
    const candidate = { ...existing, ...input, id, updatedAt: now() };
    const parsed = parse(recordSchema, candidate);
    if (parsed.error) return fail(parsed.error, parsed.issues);
    const identity = identityError(parsed.data);
    if (identity) return fail(identity);
    const hierarchy = hierarchyError(parsed.data);
    if (hierarchy) return fail(hierarchy);
    const validation = validate?.(get(), parsed.data, existing);
    if (validation) return fail(validation.error, validation.issues);
    replace(collection, id, parsed.data);
    return ok(parsed.data);
  };

  const deleteRecord = (collection, id) => {
    if (!get()[collection].some((item) => item.id === id)) return fail('Record not found.');
    set({ [collection]: get()[collection].filter((item) => item.id !== id) });
    return ok(id);
  };

  return {
    ...checkInOutDemoData,

    addCheckIn(input) {
      return addRecord({
        collection: 'checkIns',
        inputSchema: checkInInputSchema,
        recordSchema: checkInSchema,
        prefix: 'CIN',
        sequenceKey: 'checkInSequence',
        input,
        validate(state, data) {
          if (data.status === 'Completed') return { error: 'Use the completeCheckIn workflow to complete a check-in.' };
          if (data.bookingId && !useBookingStore.getState().getBookingById(data.bookingId)) return { error: 'Booking not found.' };
          if (data.reservationId && !useBookingStore.getState().getReservationById(data.reservationId)) return { error: 'Reservation not found.' };
          if (data.allocationId && !useRoomManagementStore.getState().allocations.some((item) => item.id === data.allocationId)) {
            return { error: 'Allocation not found.' };
          }
          if (data.status === 'Completed' && !data.allocationId) return { error: 'Completed check-ins require an allocation.' };
          if (data.bookingId && state.checkIns.some((item) => item.bookingId === data.bookingId && item.status !== 'Cancelled')) {
            return { error: 'A check-in already exists for this booking.' };
          }
          if (state.checkIns.some((item) => item.residentId === data.residentId && item.checkInDate === data.checkInDate && item.status !== 'Cancelled')) {
            return { error: 'A check-in already exists for this resident on the selected date.' };
          }
          const allocation = useRoomManagementStore.getState().allocations.find((item) => item.id === data.allocationId);
          if (allocation && !parentMatches(allocation, data)) return { error: 'Allocation does not match the check-in hierarchy.' };
          const booking = data.bookingId ? useBookingStore.getState().getBookingById(data.bookingId) : null;
          if (booking && (booking.residentId !== data.residentId || (booking.bedId && booking.bedId !== data.bedId))) {
            return { error: 'Booking does not match the check-in resident or bed.' };
          }
          return null;
        },
        entry: (record) => ({
          checkInId: record.id,
          residentId: record.residentId,
          propertyId: record.propertyId,
          type: record.status === 'Completed' ? 'checked-in' : 'check-in-scheduled',
          title: record.status === 'Completed' ? 'Check-in completed' : 'Check-in scheduled',
          description: `${record.id} was ${record.status.toLowerCase()} for ${record.residentName}.`,
          details: { bedId: record.bedId, bookingId: record.bookingId },
        }),
      });
    },
    createCheckIn(input) {
      return get().addCheckIn(input);
    },
    updateCheckIn(id, input) {
      return updateRecord({
        collection: 'checkIns',
        recordSchema: checkInSchema,
        id,
        input,
        validate(state, data, existing) {
          if (existing.status === 'Completed' && data.status === 'Scheduled') return { error: 'A completed check-in cannot be rescheduled.' };
          if (data.status === 'Completed' && state.settings.requireInspectionAtCheckIn && !state.inspections.some(
            (item) => item.checkInId === id && item.type === 'Check-In' && item.status === 'Completed',
          )) return { error: 'A completed check-in inspection is required.' };
          return null;
        },
      });
    },
    cancelCheckIn(id, reason = '') {
      const existing = get().getCheckInById(id);
      if (!existing) return fail('Check-in not found.');
      if (existing.status === 'Completed') return fail('A completed check-in cannot be cancelled.');
      return get().updateCheckIn(id, {
        status: 'Cancelled',
        notes: `${existing.notes}${reason ? ` ${reason}` : ''}`.trim(),
      });
    },

    addCheckOut(input) {
      return addRecord({
        collection: 'checkOuts',
        inputSchema: checkOutInputSchema,
        recordSchema: checkOutSchema,
        prefix: 'COUT',
        sequenceKey: 'checkOutSequence',
        input,
        validate(state, data) {
          if (data.status === 'Completed') return { error: 'Use the finalizeCheckout workflow to complete a check-out.' };
          const allocation = useRoomManagementStore.getState().allocations.find((item) => item.id === data.allocationId);
          if (!allocation) return { error: 'Allocation not found.' };
          if (!parentMatches(allocation, data)) return { error: 'Allocation does not match the check-out hierarchy.' };
          if (state.checkOuts.some((item) => item.allocationId === data.allocationId && item.status !== 'Cancelled')) {
            return { error: 'A check-out already exists for this allocation.' };
          }
          const checkIn = data.checkInId ? get().getCheckInById(data.checkInId) : null;
          if (data.checkInId && !checkIn) return { error: 'Check-in not found.' };
          if (checkIn && !parentMatches(checkIn, data)) return { error: 'Check-in does not match the check-out resident or hierarchy.' };
          const inspection = data.inspectionId ? get().getInspectionById(data.inspectionId) : null;
          if (data.inspectionId && !inspection) return { error: 'Inspection not found.' };
          return null;
        },
        entry: (record) => ({
          checkOutId: record.id,
          residentId: record.residentId,
          propertyId: record.propertyId,
          type: record.status === 'Completed' ? 'checked-out' : 'check-out-scheduled',
          title: record.status === 'Completed' ? 'Check-out completed' : 'Check-out scheduled',
          description: `${record.id} was ${record.status.toLowerCase()} for ${record.residentName}.`,
          details: { bedId: record.bedId, allocationId: record.allocationId },
        }),
      });
    },
    createCheckOut(input) {
      return get().addCheckOut(input);
    },
    updateCheckOut(id, input) {
      return updateRecord({
        collection: 'checkOuts',
        recordSchema: checkOutSchema,
        id,
        input,
        validate(state, data, existing) {
          if (existing.status === 'Completed' && data.status !== 'Completed') return { error: 'A completed check-out cannot be reopened.' };
          if (data.status === 'Completed') {
            if (state.settings.requireInspectionAtCheckOut && !state.inspections.some(
              (item) => item.checkOutId === id && item.type === 'Check-Out' && item.status === 'Completed',
            )) return { error: 'A completed check-out inspection is required.' };
            if (state.settings.requireInventoryReturn && !state.inventoryReturns.some((item) => item.checkOutId === id)) {
              return { error: 'An inventory return is required before completion.' };
            }
            if (state.settings.requireKeysReturn && !state.keyHandovers.some(
              (item) => item.checkOutId === id && item.direction === 'Returned',
            )) return { error: 'Returned keys are required before completion.' };
            if (state.settings.requireMeterReading && !state.meterReadings.some((item) => item.checkOutId === id)) {
              return { error: 'A closing meter reading is required before completion.' };
            }
          }
          return null;
        },
      });
    },
    cancelCheckOut(id, reason = '') {
      const existing = get().getCheckOutById(id);
      if (!existing) return fail('Check-out not found.');
      if (existing.status === 'Completed') return fail('A completed check-out cannot be cancelled.');
      return get().updateCheckOut(id, {
        status: 'Cancelled',
        notes: `${existing.notes}${reason ? ` ${reason}` : ''}`.trim(),
      });
    },

    addInspection(input) {
      return addRecord({
        collection: 'inspections',
        inputSchema: inspectionInputSchema,
        recordSchema: inspectionSchema,
        prefix: 'INS',
        sequenceKey: 'inspectionSequence',
        input,
        validate(state, data) {
          const checkIn = data.checkInId ? get().getCheckInById(data.checkInId) : null;
          const checkOut = data.checkOutId ? get().getCheckOutById(data.checkOutId) : null;
          if (data.checkInId && !checkIn) return { error: 'Check-in not found.' };
          if (data.checkOutId && !checkOut) return { error: 'Check-out not found.' };
          if (checkIn && !parentMatches(checkIn, data)) return { error: 'Inspection does not match its check-in.' };
          if (checkOut && !parentMatches(checkOut, data)) return { error: 'Inspection does not match its check-out.' };
          if (data.type === 'Check-In' && !data.checkInId) return { error: 'Check-in inspections require a check-in ID.' };
          if (data.type === 'Check-Out' && !data.checkOutId) return { error: 'Check-out inspections require a check-out ID.' };
          return null;
        },
        entry: (record) => ({
          checkInId: record.checkInId,
          checkOutId: record.checkOutId,
          inspectionId: record.id,
          residentId: record.residentId,
          propertyId: record.propertyId,
          type: 'inspected',
          title: `${record.type} inspection recorded`,
          description: `${record.id} recorded an overall ${record.overallCondition.toLowerCase()} condition.`,
          details: { damageCost: record.damageCost },
        }),
      });
    },
    createInspection(input) {
      return get().addInspection(input);
    },
    updateInspection(id, input) {
      return updateRecord({ collection: 'inspections', recordSchema: inspectionSchema, id, input });
    },
    completeInspection(id, details = {}) {
      return get().updateInspection(id, { ...details, status: 'Completed' });
    },

    addInventoryReturn(input) {
      return addRecord({
        collection: 'inventoryReturns',
        inputSchema: inventoryReturnInputSchema,
        recordSchema: inventoryReturnSchema,
        prefix: 'RET',
        sequenceKey: 'inventoryReturnSequence',
        input,
        validate(state, data) {
          const checkOut = get().getCheckOutById(data.checkOutId);
          if (!checkOut) return { error: 'Check-out not found.' };
          if (!parentMatches(checkOut, data)) return { error: 'Inventory return does not match its check-out.' };
          return null;
        },
        entry: (record) => ({
          checkOutId: record.checkOutId,
          residentId: record.residentId,
          propertyId: record.propertyId,
          type: 'inventory-returned',
          title: 'Inventory return recorded',
          description: `${record.quantityReturned} of ${record.quantityIssued} ${record.itemName} returned.`,
          details: { inventoryItemId: record.inventoryItemId, condition: record.condition },
        }),
      });
    },
    addCheckInInventory(input) {
      const parsed = parse(checkInInventoryInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const checkIn = get().getCheckInById(parsed.data.checkInId);
      if (!checkIn || !parentMatches(checkIn, parsed.data)) return fail('Inventory handover does not match its check-in.');
      const timestamp = now();
      const record = checkInInventorySchema.parse({
        ...parsed.data,
        id: `CINV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      set({ checkInInventory: [record, ...get().checkInInventory] });
      return ok(record);
    },
    updateCheckInInventory(id, input) {
      return updateRecord({ collection: 'checkInInventory', recordSchema: checkInInventorySchema, id, input });
    },
    recordInventoryReturn(input) {
      return get().addInventoryReturn(input);
    },
    updateInventoryReturn(id, input) {
      return updateRecord({ collection: 'inventoryReturns', recordSchema: inventoryReturnSchema, id, input });
    },

    addKeyHandover(input) {
      return addRecord({
        collection: 'keyHandovers',
        inputSchema: keyHandoverInputSchema,
        recordSchema: keyHandoverSchema,
        prefix: 'KEY',
        sequenceKey: 'keyHandoverSequence',
        input,
        validate(state, data) {
          const parent = data.checkInId ? get().getCheckInById(data.checkInId) : get().getCheckOutById(data.checkOutId);
          if (!parent) return { error: `${data.checkInId ? 'Check-in' : 'Check-out'} not found.` };
          if (!parentMatches(parent, data)) return { error: 'Key handover does not match its workflow record.' };
          return null;
        },
        entry: (record) => ({
          checkInId: record.checkInId,
          checkOutId: record.checkOutId,
          residentId: record.residentId,
          propertyId: record.propertyId,
          type: 'keys-handed-over',
          title: `Key ${record.direction.toLowerCase()}`,
          description: `${record.quantity} ${record.keyType.toLowerCase()} key(s) ${record.direction.toLowerCase()}.`,
          details: { keyCode: record.keyCode },
        }),
      });
    },
    recordKeyHandover(input) {
      return get().addKeyHandover(input);
    },
    issueKeys(input) {
      return get().addKeyHandover({ ...input, direction: 'Issued' });
    },
    returnKeys(input) {
      return get().addKeyHandover({ ...input, direction: 'Returned' });
    },
    updateKeyHandover(id, input) {
      return updateRecord({ collection: 'keyHandovers', recordSchema: keyHandoverSchema, id, input });
    },

    addMeterReading(input) {
      return addRecord({
        collection: 'meterReadings',
        inputSchema: meterReadingInputSchema,
        recordSchema: meterReadingSchema,
        prefix: 'MTR',
        sequenceKey: 'meterReadingSequence',
        input,
        validate(state, data) {
          const parent = data.checkInId ? get().getCheckInById(data.checkInId) : get().getCheckOutById(data.checkOutId);
          if (!parent) return { error: `${data.checkInId ? 'Check-in' : 'Check-out'} not found.` };
          if (!parentMatches(parent, data)) return { error: 'Meter reading does not match its workflow record.' };
          return null;
        },
        entry: (record) => ({
          checkInId: record.checkInId,
          checkOutId: record.checkOutId,
          residentId: record.residentId,
          propertyId: record.propertyId,
          type: 'meter-recorded',
          title: `${record.meterType} meter reading recorded`,
          description: `${record.meterType} reading changed from ${record.previousReading} to ${record.currentReading}.`,
          details: { unitsConsumed: record.unitsConsumed, amount: record.amount },
        }),
      });
    },
    recordMeterReading(input) {
      return get().addMeterReading(input);
    },
    updateMeterReading(id, input) {
      return updateRecord({ collection: 'meterReadings', recordSchema: meterReadingSchema, id, input });
    },

    addActivity(input) {
      const parsed = parse(checkInOutActivityInputSchema, input);
      if (parsed.error) return fail(parsed.error, parsed.issues);
      const record = activity(parsed.data);
      set({ activities: [record, ...get().activities] });
      return ok(record);
    },
    logActivity(input) {
      return get().addActivity(input);
    },

    deleteCheckIn(id) {
      const record = get().getCheckInById(id);
      if (!record) return fail('Check-in not found.');
      if (record.status === 'Completed') return fail('Completed check-ins cannot be deleted.');
      return deleteRecord('checkIns', id);
    },
    deleteCheckOut(id) {
      const record = get().getCheckOutById(id);
      if (!record) return fail('Check-out not found.');
      if (record.status === 'Completed') return fail('Completed check-outs cannot be deleted.');
      return deleteRecord('checkOuts', id);
    },
    deleteInspection(id) {
      return deleteRecord('inspections', id);
    },
    deleteInventoryReturn(id) {
      return deleteRecord('inventoryReturns', id);
    },
    deleteKeyHandover(id) {
      return deleteRecord('keyHandovers', id);
    },
    deleteMeterReading(id) {
      return deleteRecord('meterReadings', id);
    },

    updateSettings(input) {
      const parsed = parse(checkInOutSettingsSchema, { ...get().settings, ...input });
      if (parsed.error) return fail(parsed.error, parsed.issues);
      set({ settings: parsed.data });
      return ok(parsed.data);
    },
    getCheckInById(id) {
      return get().checkIns.find((item) => item.id === id) ?? null;
    },
    getCheckOutById(id) {
      return get().checkOuts.find((item) => item.id === id) ?? null;
    },
    getInspectionById(id) {
      return get().inspections.find((item) => item.id === id) ?? null;
    },
    getInventoryReturnById(id) {
      return get().inventoryReturns.find((item) => item.id === id) ?? null;
    },
    getKeyHandoverById(id) {
      return get().keyHandovers.find((item) => item.id === id) ?? null;
    },
    getMeterReadingById(id) {
      return get().meterReadings.find((item) => item.id === id) ?? null;
    },
    getCheckInsForResident(residentId) {
      return get().checkIns.filter((item) => item.residentId === residentId);
    },
    getCheckOutsForResident(residentId) {
      return get().checkOuts.filter((item) => item.residentId === residentId);
    },
    getInspectionsForProperty(propertyId) {
      return get().inspections.filter((item) => item.propertyId === propertyId);
    },
    getWorkflowForResident(residentId) {
      return {
        checkIns: get().getCheckInsForResident(residentId),
        checkOuts: get().getCheckOutsForResident(residentId),
        activities: get().activities.filter((item) => item.residentId === residentId),
      };
    },
    resetCheckInOutData() {
      set(checkInOutDemoData);
      return ok(checkInOutDemoData);
    },
  };
}

export const useCheckInOutStore = create(
  persist(createStoreActions, {
    name: 'pg-hostel:check-in-out-store',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => Object.fromEntries(PERSISTED_COLLECTIONS.map((collection) => [collection, state[collection]])),
    version: 1,
    migrate: (persisted) => validPersistedData(persisted),
    merge: (persisted, current) => ({ ...current, ...validPersistedData(persisted) }),
  }),
);

export const checkInOutStore = useCheckInOutStore;
export default useCheckInOutStore;
