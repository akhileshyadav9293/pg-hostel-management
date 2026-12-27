import { useBookingStore } from '@/features/bookings/store/bookingStore';
import { usePropertyStore } from '@/features/properties/store/propertyStore';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';
import {
  checkInInputSchema,
  checkOutInputSchema,
  inspectionInputSchema,
  inventoryReturnInputSchema,
  keyHandoverInputSchema,
  meterReadingInputSchema,
} from '../schemas/checkInOutSchemas';
import { useCheckInOutStore } from '../store/checkInOutStore';

const ok = (data) => ({ ok: true, data });
const fail = (error, issues = [], code = 'VALIDATION_ERROR') => ({ ok: false, error, issues, code });

function parse(schema, input, label, issues) {
  const result = schema.safeParse(input);
  if (!result.success) {
    result.error.issues.forEach((issue) => {
      issues.push({ path: [label, ...issue.path].filter(Boolean).join('.'), message: issue.message });
    });
    return null;
  }
  return result.data;
}

function firstError(issues) {
  return fail(issues[0]?.message ?? 'Invalid workflow data.', issues);
}

function residentAndHierarchy(input, issues) {
  const residents = useResidentStore.getState();
  const rooms = useRoomManagementStore.getState();
  const resident = residents.getResidentById(input.residentId);
  if (!resident) issues.push({ path: 'residentId', message: 'Resident not found.' });
  const bed = rooms.getBedById(input.bedId);
  if (!bed) {
    issues.push({ path: 'bedId', message: 'Bed not found.' });
  } else {
    for (const field of ['propertyId', 'buildingId', 'floorId', 'roomId']) {
      if (input[field] !== bed[field]) {
        issues.push({ path: field, message: 'The selected bed does not belong to this hierarchy.' });
      }
    }
  }
  return { resident, bed };
}

function childIdentityMatches(parent, child, label, issues) {
  for (const field of ['residentId', 'propertyId', 'roomId', 'bedId']) {
    if (parent[field] !== child[field]) issues.push({ path: `${label}.${field}`, message: `${label} does not match the workflow record.` });
  }
}

function arrayInput(input, key) {
  const value = input[key];
  return value == null ? [] : Array.isArray(value) ? value : [value];
}

export function validateCompleteCheckIn(input = {}) {
  const issues = [];
  const workflow = input.checkIn ?? input;
  const bookings = useBookingStore.getState();
  const booking = bookings.getBookingById(workflow.bookingId);
  if (booking && !['Pending', 'Confirmed'].includes(booking.status)) {
    issues.push({ path: 'bookingId', message: 'Only a pending or confirmed booking can be checked in.' });
  }
  const resident = useResidentStore.getState().getResidentById(workflow.residentId ?? booking?.residentId);
  const rooms = useRoomManagementStore.getState();
  const bedId = workflow.bedId ?? booking?.bedId;
  const bed = bedId ? rooms.getBedById(bedId) : null;
  const checkIn = parse(checkInInputSchema, {
    ...workflow,
    residentId: workflow.residentId ?? booking?.residentId,
    residentName: workflow.residentName ?? resident?.fullName,
    propertyId: workflow.propertyId ?? booking?.propertyId ?? bed?.propertyId,
    buildingId: workflow.buildingId ?? booking?.buildingId ?? bed?.buildingId,
    floorId: workflow.floorId ?? booking?.floorId ?? bed?.floorId,
    roomId: workflow.roomId ?? booking?.roomId ?? bed?.roomId,
    bedId,
    checkInDate: workflow.checkInDate ?? workflow.allocationDate ?? new Date().toISOString().slice(0, 10),
    expectedCheckOutDate: workflow.expectedCheckOutDate ?? booking?.expectedCheckOutDate ?? '',
    status: 'Completed',
  }, 'checkIn', issues);
  if (checkIn) {
    residentAndHierarchy(checkIn, issues);
    if (booking && booking.residentId !== checkIn.residentId) issues.push({ path: 'residentId', message: 'Resident does not match the booking.' });
    if (booking && booking.bedId && booking.bedId !== checkIn.bedId) issues.push({ path: 'bedId', message: 'Bed does not match the booking.' });
    if (booking?.reservationId) {
      const reservation = bookings.getReservationById(booking.reservationId);
      if (!reservation || !['Active', 'Confirmed'].includes(reservation.status)) {
        issues.push({ path: 'bookingId', message: 'The linked reservation is not active.' });
      }
    }
    const activeReservation = bookings.getActiveReservationForBed(checkIn.bedId);
    if (bed && bed.baseStatus === 'Reserved' && (!activeReservation || activeReservation.bookingId !== booking?.id)) {
      issues.push({ path: 'bedId', message: 'The reserved bed is not held by this booking.' });
    }
    if (bed && (bed.isOccupied || !['Available', 'Reserved'].includes(bed.baseStatus))) {
      issues.push({ path: 'bedId', message: 'The selected bed cannot be allocated for check-in.' });
    }
    if (resident?.status === 'Reserved' && resident.bedId !== checkIn.bedId) {
      issues.push({ path: 'bedId', message: 'Resident reservation does not match the selected bed.' });
    }
    if (useRoomManagementStore.getState().getActiveAllocationForResident(checkIn.residentId)) {
      issues.push({ path: 'residentId', message: 'Resident already has an active allocation.' });
    }
    if (useCheckInOutStore.getState().checkIns.some(
      (item) => item.bookingId === checkIn.bookingId && item.status !== 'Cancelled',
    )) issues.push({ path: 'bookingId', message: 'A check-in already exists for this booking.' });
  }

  const provisionalCheckIn = checkIn ? { ...checkIn, id: 'CIN-2099-9999' } : null;
  const settings = useCheckInOutStore.getState().settings;
  const inspectionValue = input.inspection ?? workflow.inspection;
  if (settings.requireInspectionAtCheckIn && !inspectionValue) {
    issues.push({ path: 'inspection', message: 'A completed check-in inspection is required.' });
  }
  const inspection = inspectionValue && provisionalCheckIn
    ? parse(inspectionInputSchema, {
      ...inspectionValue,
      checkInId: provisionalCheckIn.id,
      type: 'Check-In',
      propertyId: provisionalCheckIn.propertyId,
      buildingId: provisionalCheckIn.buildingId,
      floorId: provisionalCheckIn.floorId,
      roomId: provisionalCheckIn.roomId,
      bedId: provisionalCheckIn.bedId,
      residentId: provisionalCheckIn.residentId,
      residentName: provisionalCheckIn.residentName,
      inspectionDate: inspectionValue.inspectionDate ?? provisionalCheckIn.checkInDate,
      status: 'Completed',
    }, 'inspection', issues)
    : null;
  const keyHandovers = [];
  for (const [index, item] of arrayInput(input, 'keyHandovers').entries()) {
    const parsed = provisionalCheckIn ? parse(keyHandoverInputSchema, {
      ...item,
      checkInId: provisionalCheckIn.id,
      checkOutId: '',
      direction: 'Issued',
      propertyId: provisionalCheckIn.propertyId,
      roomId: provisionalCheckIn.roomId,
      bedId: provisionalCheckIn.bedId,
      residentId: provisionalCheckIn.residentId,
    }, `keyHandovers.${index}`, issues) : null;
    if (parsed) {
      childIdentityMatches(provisionalCheckIn, parsed, `keyHandovers.${index}`, issues);
      keyHandovers.push(parsed);
    }
  }
  const meterReadings = [];
  for (const [index, item] of arrayInput(input, 'meterReadings').entries()) {
    const parsed = provisionalCheckIn ? parse(meterReadingInputSchema, {
      ...item,
      checkInId: provisionalCheckIn.id,
      checkOutId: '',
      propertyId: provisionalCheckIn.propertyId,
      roomId: provisionalCheckIn.roomId,
      bedId: provisionalCheckIn.bedId,
      residentId: provisionalCheckIn.residentId,
    }, `meterReadings.${index}`, issues) : null;
    if (parsed) {
      childIdentityMatches(provisionalCheckIn, parsed, `meterReadings.${index}`, issues);
      meterReadings.push(parsed);
    }
  }
  if (issues.length) return firstError(issues);
  return ok({ booking, checkIn, inspection, keyHandovers, meterReadings });
}

export function validateFinalizeCheckout(input = {}) {
  const issues = [];
  const workflow = input.checkOut ?? input;
  const residents = useResidentStore.getState();
  const rooms = useRoomManagementStore.getState();
  const resident = residents.getResidentById(workflow.residentId);
  const allocation = rooms.getActiveAllocationForResident(workflow.residentId);
  if (!resident) issues.push({ path: 'residentId', message: 'Resident not found.' });
  if (!allocation) issues.push({ path: 'residentId', message: 'Resident has no active bed allocation.' });
  const checkOut = parse(checkOutInputSchema, {
    ...workflow,
    residentId: workflow.residentId ?? resident?.id,
    residentName: workflow.residentName ?? resident?.fullName,
    propertyId: workflow.propertyId ?? allocation?.propertyId,
    buildingId: workflow.buildingId ?? allocation?.buildingId,
    floorId: workflow.floorId ?? allocation?.floorId,
    roomId: workflow.roomId ?? allocation?.roomId,
    bedId: workflow.bedId ?? allocation?.bedId,
    allocationId: workflow.allocationId ?? allocation?.id,
    checkOutDate: workflow.checkOutDate ?? new Date().toISOString().slice(0, 10),
    inspectionId: 'pending-inspection',
    status: 'Completed',
    inventoryReturned: arrayInput(input, 'inventoryReturns').length > 0,
    keysReturned: arrayInput(input, 'keyHandovers').length > 0,
    meterReadingRecorded: arrayInput(input, 'meterReadings').length > 0,
  }, 'checkOut', issues);
  if (checkOut) {
    residentAndHierarchy(checkOut, issues);
    if (allocation) {
      for (const field of ['propertyId', 'buildingId', 'floorId', 'roomId', 'bedId']) {
        if (checkOut[field] !== allocation[field]) issues.push({ path: field, message: 'Check-out does not match the active allocation.' });
      }
      if (checkOut.allocationId !== allocation.id) issues.push({ path: 'allocationId', message: 'Check-out does not match the active allocation ID.' });
    }
    if (useCheckInOutStore.getState().checkOuts.some(
      (item) => item.allocationId === checkOut.allocationId && item.status !== 'Cancelled',
    )) issues.push({ path: 'allocationId', message: 'A check-out already exists for this allocation.' });
  }

  const provisional = checkOut ? { ...checkOut, id: 'COUT-2099-9999', status: 'Completed' } : null;
  const settings = useCheckInOutStore.getState().settings;
  const inspectionValue = input.inspection ?? workflow.inspection;
  if (settings.requireInspectionAtCheckOut && !inspectionValue) issues.push({ path: 'inspection', message: 'A completed check-out inspection is required.' });
  const inspection = inspectionValue && provisional
    ? parse(inspectionInputSchema, {
      ...inspectionValue,
      checkOutId: provisional.id,
      checkInId: inspectionValue.checkInId ?? provisional.checkInId ?? '',
      type: 'Check-Out',
      ...Object.fromEntries(['propertyId', 'buildingId', 'floorId', 'roomId', 'bedId', 'residentId', 'residentName'].map((field) => [field, provisional[field]])),
      inspectionDate: inspectionValue.inspectionDate ?? provisional.checkOutDate,
      status: 'Completed',
    }, 'inspection', issues)
    : null;

  const inventoryReturns = [];
  for (const [index, item] of arrayInput(input, 'inventoryReturns').entries()) {
    const parsed = provisional ? parse(inventoryReturnInputSchema, {
      ...item,
      checkOutId: provisional.id,
      residentId: provisional.residentId,
      propertyId: provisional.propertyId,
      roomId: provisional.roomId,
      bedId: provisional.bedId,
    }, `inventoryReturns.${index}`, issues) : null;
    if (parsed) {
      childIdentityMatches(provisional, parsed, `inventoryReturns.${index}`, issues);
      inventoryReturns.push(parsed);
    }
  }
  const keyHandovers = [];
  for (const [index, item] of arrayInput(input, 'keyHandovers').entries()) {
    const parsed = provisional ? parse(keyHandoverInputSchema, {
      ...item,
      checkInId: '',
      checkOutId: provisional.id,
      direction: 'Returned',
      residentId: provisional.residentId,
      propertyId: provisional.propertyId,
      roomId: provisional.roomId,
      bedId: provisional.bedId,
    }, `keyHandovers.${index}`, issues) : null;
    if (parsed) {
      childIdentityMatches(provisional, parsed, `keyHandovers.${index}`, issues);
      keyHandovers.push(parsed);
    }
  }
  const meterReadings = [];
  for (const [index, item] of arrayInput(input, 'meterReadings').entries()) {
    const parsed = provisional ? parse(meterReadingInputSchema, {
      ...item,
      checkInId: '',
      checkOutId: provisional.id,
      residentId: provisional.residentId,
      propertyId: provisional.propertyId,
      roomId: provisional.roomId,
      bedId: provisional.bedId,
    }, `meterReadings.${index}`, issues) : null;
    if (parsed) {
      childIdentityMatches(provisional, parsed, `meterReadings.${index}`, issues);
      meterReadings.push(parsed);
    }
  }
  if (settings.requireInventoryReturn && !inventoryReturns.length) issues.push({ path: 'inventoryReturns', message: 'At least one inventory return is required.' });
  if (settings.requireKeysReturn && !keyHandovers.length) issues.push({ path: 'keyHandovers', message: 'At least one returned key record is required.' });
  if (settings.requireMeterReading && !meterReadings.length) issues.push({ path: 'meterReadings', message: 'At least one closing meter reading is required.' });
  if (inspection?.damageCost > 0 && inspection.items.every((item) => !item.damageFound)) {
    issues.push({ path: 'inspection.damageCost', message: 'Damage cost requires a damaged inspection item.' });
  }
  if (issues.length) return firstError(issues);
  return ok({ checkOut, inspection, inventoryReturns, keyHandovers, meterReadings, allocation });
}

function snapshotStores() {
  return [
    useCheckInOutStore,
    useBookingStore,
    useResidentStore,
    useRoomManagementStore,
    usePropertyStore,
  ].map((store) => ({ store, state: store.getState() }));
}

function rollback(snapshot) {
  snapshot.forEach(({ store, state }) => store.setState(state, true));
}

function requireResult(result) {
  if (!result?.ok) throw new Error(result?.error ?? 'Workflow action failed.', { cause: result });
  return result.data;
}

export function completeCheckIn(input = {}) {
  const validation = validateCompleteCheckIn(input);
  if (!validation.ok) return validation;
  const snapshot = snapshotStores();
  try {
    const allocationResult = validation.data.booking
      ? useBookingStore.getState().checkInBooking(validation.data.booking.id, validation.data.checkIn)
      : useResidentStore.getState().assignBed({
        residentId: validation.data.checkIn.residentId,
        bedId: validation.data.checkIn.bedId,
        allocationDate: validation.data.checkIn.checkInDate,
        expectedVacatingDate: validation.data.checkIn.expectedCheckOutDate,
        monthlyRent: input.monthlyRent ?? 0,
        securityDeposit: input.securityDeposit ?? 0,
        notes: validation.data.checkIn.notes,
      });
    const converted = requireResult(allocationResult);
    const allocation = converted.allocation ?? converted;
    const checkInRecord = requireResult(useCheckInOutStore.getState().addCheckIn({
      ...validation.data.checkIn,
      allocationId: allocation.id,
      reservationId: converted.reservation?.id ?? validation.data.booking?.reservationId ?? '',
      status: 'Scheduled',
    }));
    const inspection = validation.data.inspection
      ? requireResult(useCheckInOutStore.getState().addInspection({
        ...validation.data.inspection,
        checkInId: checkInRecord.id,
      }))
      : null;
    for (const item of input.inventoryHandover ?? []) {
      requireResult(useCheckInOutStore.getState().addCheckInInventory({
        checkInId: checkInRecord.id,
        residentId: checkInRecord.residentId,
        propertyId: checkInRecord.propertyId,
        roomId: checkInRecord.roomId,
        bedId: checkInRecord.bedId,
        itemName: item.name,
        quantity: Number(item.quantity ?? item.issuedQuantity ?? 1),
        condition: item.condition,
        handoverDate: checkInRecord.checkInDate,
        remarks: item.remarks ?? '',
      }));
    }
    const keyHandovers = validation.data.keyHandovers.map((record) => requireResult(
      useCheckInOutStore.getState().addKeyHandover({ ...record, checkInId: checkInRecord.id }),
    ));
    const meterReadings = validation.data.meterReadings.map((record) => requireResult(
      useCheckInOutStore.getState().addMeterReading({ ...record, checkInId: checkInRecord.id }),
    ));
    const completedCheckIn = requireResult(useCheckInOutStore.getState().updateCheckIn(checkInRecord.id, { status: 'Completed' }));
    requireResult(useCheckInOutStore.getState().addActivity({
      checkInId: completedCheckIn.id,
      residentId: completedCheckIn.residentId,
      propertyId: completedCheckIn.propertyId,
      type: 'checked-in',
      title: 'Check-in completed',
      description: `${completedCheckIn.residentName} completed check-in and bed allocation.`,
      details: { allocationId: completedCheckIn.allocationId, bookingId: completedCheckIn.bookingId },
    }));
    return ok({ checkIn: completedCheckIn, booking: converted.booking ?? (validation.data.booking ? useBookingStore.getState().getBookingById(validation.data.booking.id) : null), reservation: converted.reservation ?? null, allocation, inspection, keyHandovers, meterReadings });
  } catch (error) {
    rollback(snapshot);
    const cause = error.cause;
    return fail(cause?.error ?? error.message ?? 'Check-in workflow failed.', cause?.issues ?? [], 'WORKFLOW_ROLLED_BACK');
  }
}

export function finalizeCheckout(input = {}) {
  const validation = validateFinalizeCheckout(input);
  if (!validation.ok) return validation;
  const snapshot = snapshotStores();
  try {
    const draft = requireResult(useCheckInOutStore.getState().addCheckOut({
      ...validation.data.checkOut,
      status: 'Scheduled',
      inspectionId: '',
      inventoryReturned: false,
      keysReturned: false,
      meterReadingRecorded: false,
    }));
    const inspection = validation.data.inspection
      ? requireResult(useCheckInOutStore.getState().addInspection({
        ...validation.data.inspection,
        checkOutId: draft.id,
        checkInId: validation.data.inspection.checkInId.startsWith('CIN-') ? validation.data.inspection.checkInId : '',
      }))
      : null;
    const inventoryReturns = validation.data.inventoryReturns.map((record) => requireResult(
      useCheckInOutStore.getState().addInventoryReturn({ ...record, checkOutId: draft.id }),
    ));
    const keyHandovers = validation.data.keyHandovers.map((record) => requireResult(
      useCheckInOutStore.getState().addKeyHandover({ ...record, checkOutId: draft.id }),
    ));
    const meterReadings = validation.data.meterReadings.map((record) => requireResult(
      useCheckInOutStore.getState().addMeterReading({ ...record, checkOutId: draft.id }),
    ));
    requireResult(useResidentStore.getState().releaseBed({
      residentId: draft.residentId,
      releaseDate: draft.checkOutDate,
    }));
    const checkOut = requireResult(useCheckInOutStore.getState().updateCheckOut(draft.id, {
      status: 'Completed',
      inspectionId: inspection?.id ?? '',
      inventoryReturned: inventoryReturns.length > 0,
      keysReturned: keyHandovers.length > 0,
      meterReadingRecorded: meterReadings.length > 0,
    }));
    requireResult(useCheckInOutStore.getState().addActivity({
      checkOutId: checkOut.id,
      inspectionId: checkOut.inspectionId,
      residentId: checkOut.residentId,
      propertyId: checkOut.propertyId,
      type: 'checked-out',
      title: 'Check-out completed',
      description: `${checkOut.residentName} completed final checkout and the bed was released.`,
      details: { allocationId: checkOut.allocationId, refundAmount: checkOut.refundAmount },
    }));
    return ok({ checkOut, inspection, inventoryReturns, keyHandovers, meterReadings, allocation: validation.data.allocation });
  } catch (error) {
    rollback(snapshot);
    const cause = error.cause;
    return fail(cause?.error ?? error.message ?? 'Check-out workflow failed.', cause?.issues ?? [], 'WORKFLOW_ROLLED_BACK');
  }
}

export const checkInOutWorkflowService = {
  validateCompleteCheckIn,
  completeCheckIn,
  validateFinalizeCheckout,
  finalizeCheckout,
};

export default checkInOutWorkflowService;
