import { z } from 'zod';

import { ALLOCATION_STATUSES, ENTITY_STATUSES, ROOM_TYPES } from '../data/roomDemoData';

const id = z.string().trim().min(1, 'ID is required');
const text = (label) => z.string().trim().min(1, `${label} is required`).max(120);
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid YYYY-MM-DD date');
const money = z.coerce.number().min(0, 'Amount cannot be negative');
const status = z.enum(ENTITY_STATUSES);
const bedStatus = z.enum(['Available', 'Occupied', 'Reserved', 'Maintenance', 'Inactive']);

export const buildingSchema = z.object({
  id,
  propertyId: id,
  name: text('Building name'),
  code: text('Building code'),
  type: z.enum(['Residential', 'Hostel Block', 'PG Block', 'Dormitory', 'Other']).default('PG Block'),
  description: z.string().trim().max(500).default(''),
  address: z.string().trim().max(300).default(''),
  managerName: z.string().trim().max(120).default(''),
  contactNumber: z.string().trim().refine(
    (value) => !value || /^[6-9]\d{9}$/.test(value),
    'Enter a valid 10-digit mobile number',
  ).default(''),
  floors: z.coerce.number().int().positive('Number of floors must be positive').default(1),
  coverImage: z.string().default(''),
  galleryImages: z.array(z.string()).default([]),
  status,
  notes: z.string().trim().max(500).default(''),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const floorSchema = z.object({
  id,
  propertyId: id,
  buildingId: id,
  number: z.coerce.number().int().min(-3, 'Use Basement 3 through the numbered floors'),
  name: text('Floor name'),
  status,
  description: z.string().trim().max(500).default(''),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const roomSchema = z.object({
  id,
  propertyId: id,
  buildingId: id,
  floorId: id,
  number: text('Room number'),
  name: z.string().trim().max(120).default(''),
  code: z.string().trim().min(1, 'Room code is required').max(120),
  category: z.enum(['Single Sharing', 'Double Sharing', 'Triple Sharing', 'Four Sharing', 'Five Sharing', 'Dormitory', 'Custom Capacity']).default('Double Sharing'),
  type: z.enum(ROOM_TYPES),
  description: z.string().trim().max(500).default(''),
  bedCapacity: z.coerce.number().int().positive('Bed capacity must be positive').default(2),
  bedConfiguration: z.string().trim().max(120).default('Standard beds'),
  roomSize: z.string().trim().max(80).default(''),
  attachedBathroom: z.boolean().default(false),
  balcony: z.boolean().default(false),
  status,
  monthlyRent: money,
  securityDeposit: money.default(0),
  bookingAmount: money.default(0),
  electricityCharges: money.default(0),
  maintenanceCharges: money.default(0),
  amenities: z.array(z.string().trim().min(1)).default([]),
  notes: z.string().trim().max(500).default(''),
  internalRemarks: z.string().trim().max(500).default(''),
  coverImage: z.string().default(''),
  galleryImages: z.array(z.string()).default([]),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const bedSchema = z.object({
  id,
  propertyId: id,
  buildingId: id,
  floorId: id,
  roomId: id,
  number: z.coerce.number().int().positive('Bed number must be positive'),
  code: text('Bed code'),
  label: z.string().trim().max(80).default(''),
  type: z.enum(['Single Bed', 'Bunk Bed - Upper', 'Bunk Bed - Lower', 'Double Bed', 'Custom']).default('Single Bed'),
  description: z.string().trim().max(500).default(''),
  status: bedStatus,
  monthlyRent: money.optional(),
  securityDeposit: money.default(0),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const residentSchema = z.object({
  id,
  name: text('Resident name'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')),
  homeState: z.string().trim().max(80).default(''),
  status: z.enum(['Active', 'Inactive']),
  emergencyContact: z.string().trim().refine(
    (value) => !value || /^[6-9]\d{9}$/.test(value),
    'Enter a valid 10-digit emergency mobile number',
  ).default(''),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const allocationFields = {
  propertyId: id,
  buildingId: id,
  floorId: id,
  roomId: id,
  bedId: id,
  residentId: id,
  startDate: date,
  endDate: z.string().trim().refine(
    (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
    'Use a valid YYYY-MM-DD date',
  ).default(''),
  status: z.enum(ALLOCATION_STATUSES),
  monthlyRent: money,
  securityDeposit: money.default(0),
  allocationDate: date.optional(),
  expectedVacatingDate: date.or(z.literal('')).optional(),
  releasedDate: date.or(z.literal('')).optional(),
  residentName: z.string().trim().max(120).optional(),
  residentPhone: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(500).default(''),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
};

function validateAllocationDates(allocation, context) {
  if (allocation.endDate && allocation.endDate < allocation.startDate) {
    context.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'End date cannot be before the start date',
    });
  }
  if (allocation.status === 'Completed' && !allocation.endDate) {
    context.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'Completed allocations require an end date',
    });
  }
}

export const allocationSchema = z.object({ id, ...allocationFields }).superRefine(validateAllocationDates);

export const buildingInputSchema = buildingSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const floorInputSchema = floorSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const roomInputSchema = roomSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const bedInputSchema = bedSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const residentInputSchema = residentSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const allocationInputSchema = z.object({
  ...allocationFields,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
}).omit({ createdAt: true, updatedAt: true }).superRefine(validateAllocationDates);
export const roomFormSchema = roomInputSchema;
export const buildingFormSchema = z.object({
  name: z.string().trim().min(1, 'Building name is required').max(120),
  code: z.string().trim().min(1, 'Building code is required').max(120),
  propertyId: id,
  type: z.enum(['Residential', 'Hostel Block', 'PG Block', 'Dormitory', 'Other']),
  description: z.string().trim().max(500).default(''),
  address: z.string().trim().max(300).default(''),
  managerName: z.string().trim().min(1, 'Manager name is required').max(120),
  contactNumber: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  floors: z.coerce.number().int().positive('Number of floors must be positive'),
  status: z.enum(ENTITY_STATUSES),
  notes: z.string().trim().max(500).default(''),
  coverImage: z.string().default(''),
  galleryImages: z.array(z.string()).default([]),
});
export const floorFormSchema = floorInputSchema;
export const bedFormSchema = bedInputSchema;

export const allocationFormSchema = z.object({
  residentId: id,
  allocationDate: date,
  expectedVacatingDate: date.or(z.literal('')).default(''),
  monthlyRent: money,
  securityDeposit: money.default(0),
  notes: z.string().trim().max(500).default(''),
}).superRefine((allocation, context) => {
  if (allocation.expectedVacatingDate && allocation.expectedVacatingDate < allocation.allocationDate) {
    context.addIssue({
      code: 'custom',
      path: ['expectedVacatingDate'],
      message: 'Expected vacating date cannot be before the allocation date',
    });
  }
});
