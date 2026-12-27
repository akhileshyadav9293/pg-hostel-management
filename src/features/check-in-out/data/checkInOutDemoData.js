import { bookingDemoData } from '@/features/bookings/data/bookingDemoData';
import { residentDemoData } from '@/features/residents/data/residentDemoData';
import { roomDemoData } from '@/features/rooms/data/roomDemoData';

import { checkInOutDataSchema } from '../schemas/checkInOutSchemas';

const residents = residentDemoData;
const allocations = roomDemoData.allocations;
const createdAt = '2026-12-20T10:00:00.000Z';
const formatNumber = (number) => String(number).padStart(4, '0');

function hierarchy(allocation) {
  return {
    propertyId: allocation.propertyId,
    buildingId: allocation.buildingId,
    floorId: allocation.floorId,
    roomId: allocation.roomId,
    bedId: allocation.bedId,
  };
}

function inspectionItems(number, prefix) {
  return [
    {
      id: `${prefix}-item-room`,
      area: 'Room and walls',
      condition: number % 5 === 0 ? 'Fair' : 'Good',
      damageFound: number % 5 === 0,
      estimatedCost: number % 5 === 0 ? 750 : 0,
      notes: number % 5 === 0 ? 'Minor wall scuff recorded.' : 'No visible damage.',
    },
    {
      id: `${prefix}-item-furniture`,
      area: 'Furniture and storage',
      condition: 'Good',
      damageFound: false,
      estimatedCost: 0,
      notes: 'Furniture is serviceable.',
    },
    {
      id: `${prefix}-item-electrical`,
      area: 'Electrical fixtures',
      condition: 'Excellent',
      damageFound: false,
      estimatedCost: 0,
      notes: 'All fixtures tested.',
    },
  ];
}

const checkIns = Array.from({ length: 20 }, (_, index) => {
  const number = index + 1;
  const resident = residents[index];
  const allocation = allocations[index];
  const booking = bookingDemoData.bookings[index];
  return {
    id: `CIN-2026-${formatNumber(number)}`,
    ...hierarchy(allocation),
    residentId: resident.id,
    residentName: resident.fullName,
    bookingId: booking.id,
    reservationId: booking.reservationId,
    allocationId: allocation.id,
    checkInDate: allocation.allocationDate,
    checkInTime: `${String(9 + (index % 4)).padStart(2, '0')}:00`,
    expectedCheckOutDate: booking.expectedCheckOutDate,
    handledBy: 'Property Manager',
    status: 'Completed',
    identityVerified: true,
    agreementSigned: true,
    paymentCleared: true,
    welcomeKitIssued: index % 4 !== 0,
    advanceReceived: booking.amountPaid,
    securityDepositReceived: allocation.securityDeposit,
    notes: 'Demo check-in completed after document and payment verification.',
    createdAt: `${allocation.allocationDate}T09:00:00.000Z`,
    updatedAt: createdAt,
  };
});

const checkOutInspections = Array.from({ length: 15 }, (_, index) => {
  const number = index + 1;
  const resident = residents[index];
  const allocation = allocations[index];
  const id = `INS-2025-${formatNumber(number + 20)}`;
  const checkOutDate = `2025-${String((index % 9) + 1).padStart(2, '0')}-${String((index % 20) + 4).padStart(2, '0')}`;
  return {
    id,
    checkOutId: `COUT-2025-${formatNumber(number)}`,
    checkInId: checkIns[index].id,
    ...hierarchy(allocation),
    residentId: resident.id,
    residentName: resident.fullName,
    type: 'Check-Out',
    inspectionDate: checkOutDate,
    inspectedBy: 'Property Manager',
    status: 'Completed',
    overallCondition: number % 5 === 0 ? 'Fair' : 'Good',
    roomCondition: number % 5 === 0 ? 'Fair' : 'Good',
    furnitureCondition: 'Good',
    electricalCondition: 'Excellent',
    plumbingCondition: 'Good',
    cleanlinessCondition: 'Good',
    items: inspectionItems(number, id.toLowerCase()),
    damageCost: number % 5 === 0 ? 750 : 0,
    notes: 'Handover condition recorded before final settlement.',
    photos: [],
    createdAt: `${checkOutDate}T09:00:00.000Z`,
    updatedAt: createdAt,
  };
});

const checkInspections = checkIns.map((checkIn, index) => {
  const id = `INS-2026-${formatNumber(index + 1)}`;
  return {
    id,
    checkInId: checkIn.id,
    checkOutId: '',
    propertyId: checkIn.propertyId,
    buildingId: checkIn.buildingId,
    floorId: checkIn.floorId,
    roomId: checkIn.roomId,
    bedId: checkIn.bedId,
    residentId: checkIn.residentId,
    residentName: checkIn.residentName,
    type: 'Check-In',
    inspectionDate: checkIn.checkInDate,
    inspectedBy: 'Property Manager',
    status: 'Completed',
    overallCondition: 'Good',
    roomCondition: 'Good',
    furnitureCondition: 'Good',
    electricalCondition: 'Good',
    plumbingCondition: 'Good',
    cleanlinessCondition: 'Good',
    items: inspectionItems(index + 1, id.toLowerCase()),
    damageCost: 0,
    notes: 'Baseline condition captured at move-in.',
    photos: [],
    createdAt: checkIn.createdAt,
    updatedAt: createdAt,
  };
});

const inspections = [...checkInspections, ...checkOutInspections];

const checkOuts = checkOutInspections.map((inspection, index) => {
  const allocation = allocations[index];
  const resident = residents[index];
  const damageCost = inspection.damageCost;
  return {
    id: inspection.checkOutId,
    checkInId: checkIns[index].id,
    ...hierarchy(allocation),
    residentId: resident.id,
    residentName: resident.fullName,
    allocationId: allocation.id,
    noticeDate: `${inspection.inspectionDate.slice(0, 8)}${String(Math.max(1, Number(inspection.inspectionDate.slice(-2)) - 3)).padStart(2, '0')}`,
    expectedCheckOutDate: inspection.inspectionDate,
    checkOutDate: inspection.inspectionDate,
    checkOutTime: '12:00',
    reason: index % 4 === 0 ? 'Employment' : 'Lease End',
    handledBy: 'Property Manager',
    status: 'Completed',
    inspectionId: inspection.id,
    forwardingAddress: 'Forwarding address retained in the resident profile.',
    dues: 0,
    deductions: damageCost,
    refundAmount: Math.max(0, allocation.securityDeposit - damageCost),
    finalSettlementAmount: Math.max(0, allocation.securityDeposit - damageCost),
    inventoryReturned: true,
    keysReturned: true,
    meterReadingRecorded: true,
    notes: 'Historical demo check-out completed with full handover.',
    createdAt: `${inspection.inspectionDate}T08:30:00.000Z`,
    updatedAt: createdAt,
  };
});

const checkInInventory = checkIns.flatMap((checkIn) => [
  ['Mattress', 'Good'],
  ['Pillow', 'Good'],
  ['Bedsheet', 'Good'],
].map(([itemName, condition], index) => ({
  id: `CINV-2026-${String(checkIns.indexOf(checkIn) * 3 + index + 1).padStart(4, '0')}`,
  checkInId: checkIn.id,
  residentId: checkIn.residentId,
  propertyId: checkIn.propertyId,
  roomId: checkIn.roomId,
  bedId: checkIn.bedId,
  itemName,
  quantity: 1,
  condition,
  handoverDate: checkIn.checkInDate,
  remarks: 'Issued at check-in.',
  createdAt: checkIn.createdAt,
  updatedAt: checkIn.updatedAt,
})));

const inventoryReturns = checkOuts.map((checkOut, index) => ({
  id: `RET-2025-${formatNumber(index + 1)}`,
  checkOutId: checkOut.id,
  residentId: checkOut.residentId,
  propertyId: checkOut.propertyId,
  roomId: checkOut.roomId,
  bedId: checkOut.bedId,
  inventoryItemId: `inventory-${checkOut.roomId}-${index % 2 === 0 ? 'bed' : 'wardrobe'}`,
  itemName: index % 2 === 0 ? 'Bed and mattress' : 'Wardrobe',
  category: index % 3 === 0 ? 'Linen' : 'Furniture',
  quantityIssued: 1,
  quantityReturned: 1,
  condition: checkOut.deductions ? 'Damaged' : 'Good',
  damageAmount: checkOut.deductions,
  notes: checkOut.deductions ? 'Return accepted with damage deduction.' : 'Inventory returned in good condition.',
  createdAt: `${checkOut.checkOutDate}T11:00:00.000Z`,
  updatedAt: createdAt,
}));

const checkInKeys = checkIns.map((checkIn, index) => ({
  id: `KEY-2026-${formatNumber(index + 1)}`,
  checkInId: checkIn.id,
  checkOutId: '',
  residentId: checkIn.residentId,
  propertyId: checkIn.propertyId,
  roomId: checkIn.roomId,
  bedId: checkIn.bedId,
  keyCode: `ROOM-${checkIn.roomId.slice(-3)}-${index % 2 + 1}`,
  keyType: 'Room',
  direction: 'Issued',
  quantity: 1,
  status: 'Handed Over',
  handoverDate: checkIn.checkInDate,
  handoverTime: checkIn.checkInTime,
  handledBy: checkIn.handledBy,
  notes: 'Room key issued during check-in.',
  createdAt: checkIn.createdAt,
  updatedAt: createdAt,
}));

const checkOutKeys = checkOuts.map((checkOut, index) => ({
  id: `KEY-2025-${formatNumber(index + 1)}`,
  checkInId: '',
  checkOutId: checkOut.id,
  residentId: checkOut.residentId,
  propertyId: checkOut.propertyId,
  roomId: checkOut.roomId,
  bedId: checkOut.bedId,
  keyCode: checkInKeys[index].keyCode,
  keyType: 'Room',
  direction: 'Returned',
  quantity: 1,
  status: 'Handed Over',
  handoverDate: checkOut.checkOutDate,
  handoverTime: checkOut.checkOutTime,
  handledBy: checkOut.handledBy,
  notes: 'Room key returned during check-out.',
  createdAt: `${checkOut.checkOutDate}T11:30:00.000Z`,
  updatedAt: createdAt,
}));

const keyHandovers = [...checkInKeys, ...checkOutKeys];

const meterReadings = [
  ...checkIns.map((checkIn, index) => {
    const currentReading = 1000 + index * 37;
    return {
      id: `MTR-2026-${formatNumber(index + 1)}`,
      checkInId: checkIn.id,
      checkOutId: '',
      residentId: checkIn.residentId,
      propertyId: checkIn.propertyId,
      roomId: checkIn.roomId,
      bedId: checkIn.bedId,
      meterId: `meter-${checkIn.roomId}`,
      meterType: 'Electricity',
      previousReading: 950 + index * 37,
      currentReading,
      unitsConsumed: 50,
      unitRate: 8,
      amount: 400,
      readingDate: checkIn.checkInDate,
      recordedBy: checkIn.handledBy,
      notes: 'Opening meter reading captured at check-in.',
      createdAt: checkIn.createdAt,
      updatedAt: createdAt,
    };
  }),
  ...checkOuts.map((checkOut, index) => {
    const previousReading = 800 + index * 41;
    const currentReading = previousReading + 120;
    return {
      id: `MTR-2025-${formatNumber(index + 1)}`,
      checkInId: '',
      checkOutId: checkOut.id,
      residentId: checkOut.residentId,
      propertyId: checkOut.propertyId,
      roomId: checkOut.roomId,
      bedId: checkOut.bedId,
      meterId: `meter-${checkOut.roomId}`,
      meterType: 'Electricity',
      previousReading,
      currentReading,
      unitsConsumed: 120,
      unitRate: 8,
      amount: 960,
      readingDate: checkOut.checkOutDate,
      recordedBy: checkOut.handledBy,
      notes: 'Closing meter reading captured at check-out.',
      createdAt: `${checkOut.checkOutDate}T11:15:00.000Z`,
      updatedAt: createdAt,
    };
  }),
];

const activities = [
  ...checkIns.map((checkIn, index) => ({
    id: `check-in-activity-${formatNumber(index + 1)}`,
    checkInId: checkIn.id,
    residentId: checkIn.residentId,
    propertyId: checkIn.propertyId,
    type: 'checked-in',
    title: 'Check-in completed',
    description: `${checkIn.residentName} completed move-in and bed ${checkIn.bedId} was allocated.`,
    details: { bookingId: checkIn.bookingId, allocationId: checkIn.allocationId },
    at: checkIn.createdAt,
    by: checkIn.handledBy,
  })),
  ...checkOuts.map((checkOut, index) => ({
    id: `check-out-activity-${formatNumber(index + 1)}`,
    checkOutId: checkOut.id,
    inspectionId: checkOut.inspectionId,
    residentId: checkOut.residentId,
    propertyId: checkOut.propertyId,
    type: 'checked-out',
    title: 'Check-out completed',
    description: `${checkOut.residentName} completed check-out and returned bed ${checkOut.bedId}.`,
    details: { allocationId: checkOut.allocationId, refundAmount: checkOut.refundAmount },
    at: checkOut.createdAt,
    by: checkOut.handledBy,
  })),
];

export const checkInOutDemoData = checkInOutDataSchema.parse({
  checkIns,
  checkOuts,
  inspections,
  inventoryReturns,
  checkInInventory,
  keyHandovers,
  meterReadings,
  activities,
  settings: {
    requireInspectionAtCheckIn: true,
    requireInspectionAtCheckOut: true,
    requireInventoryReturn: true,
    requireKeysReturn: true,
    requireMeterReading: true,
    checkInSequence: 21,
    checkOutSequence: 16,
    inspectionSequence: 36,
    inventoryReturnSequence: 16,
    keyHandoverSequence: 36,
    meterReadingSequence: 36,
  },
});

export const demoCheckIns = checkInOutDemoData.checkIns;
export const demoCheckOuts = checkInOutDemoData.checkOuts;
export const demoInspections = checkInOutDemoData.inspections;
export default checkInOutDemoData;
