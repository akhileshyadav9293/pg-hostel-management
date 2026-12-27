import { z } from 'zod';

import { PROPERTY_CATEGORIES, PROPERTY_TYPES } from '../data/propertyConstants';

const requiredText = (label) =>
  z.string().trim().min(1, `${label} is required`);

const optionalText = z.string().trim().default('');
const positiveNumber = (label) =>
  z.coerce.number({ error: `${label} is required` }).positive(`${label} must be greater than zero`);
const nonNegativeNumber = (label) =>
  z.coerce.number({ error: `${label} is required` }).min(0, `${label} cannot be negative`);

export const propertyFormSchema = z
  .object({
    name: requiredText('Property name').max(80, 'Use 80 characters or fewer'),
    code: requiredText('Property code'),
    type: z.enum(PROPERTY_TYPES, { error: 'Select a property type' }),
    category: z.enum(PROPERTY_CATEGORIES, { error: 'Select a property category' }),
    description: z.string().trim().max(500, 'Use 500 characters or fewer').default(''),
    status: z.enum(['Active', 'Inactive']),
    ownerName: requiredText('Owner name'),
    primaryContact: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    alternateContact: z
      .string()
      .trim()
      .refine((value) => !value || /^[6-9]\d{9}$/.test(value), 'Enter a valid 10-digit Indian mobile number'),
    email: z.string().trim().email('Enter a valid email address'),
    manager: requiredText('Property manager'),
    emergencyContact: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid emergency mobile number'),
    addressLine1: requiredText('Address line 1'),
    addressLine2: optionalText,
    city: requiredText('City'),
    state: requiredText('State'),
    pinCode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit PIN code'),
    country: requiredText('Country'),
    buildingsCount: positiveNumber('Number of buildings').int('Use a whole number'),
    floors: positiveNumber('Number of floors').int('Use a whole number'),
    totalRooms: positiveNumber('Total rooms').int('Use a whole number'),
    totalBeds: positiveNumber('Total beds').int('Use a whole number'),
    maxCapacity: positiveNumber('Maximum capacity').int('Use a whole number'),
    defaultRent: positiveNumber('Default monthly rent'),
    securityDeposit: nonNegativeNumber('Security deposit'),
    bookingAmount: nonNegativeNumber('Booking amount'),
    latePaymentFee: nonNegativeNumber('Late payment fee'),
    rentDueDate: z.coerce
      .number({ error: 'Rent due date is required' })
      .int()
      .min(1, 'Use a date from 1 to 28')
      .max(28, 'Use a date from 1 to 28'),
    electricityCharges: nonNegativeNumber('Electricity charges'),
    maintenanceCharges: nonNegativeNumber('Maintenance charges'),
    amenities: z.array(z.string()).default([]),
    openingDate: z.string().min(1, 'Opening date is required'),
    notes: optionalText,
    internalRemarks: optionalText,
    coverImage: z.string().default(''),
    galleryImages: z.array(z.string()).default([]),
  })
  .superRefine((data, context) => {
    if (data.maxCapacity < data.totalBeds) {
      context.addIssue({
        code: 'custom',
        path: ['maxCapacity'],
        message: 'Capacity cannot be less than total beds',
      });
    }
    if (data.totalBeds < data.totalRooms) {
      context.addIssue({
        code: 'custom',
        path: ['totalBeds'],
        message: 'Total beds cannot be less than total rooms',
      });
    }
  });

export const defaultPropertyValues = (code) => ({
  name: '',
  code,
  type: 'Boys PG',
  category: 'Standard',
  description: '',
  status: 'Active',
  ownerName: '',
  primaryContact: '',
  alternateContact: '',
  email: '',
  manager: '',
  emergencyContact: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pinCode: '',
  country: 'India',
  buildingsCount: 1,
  floors: 1,
  totalRooms: 10,
  totalBeds: 20,
  maxCapacity: 20,
  defaultRent: 8000,
  securityDeposit: 10000,
  bookingAmount: 2000,
  latePaymentFee: 100,
  rentDueDate: 5,
  electricityCharges: 0,
  maintenanceCharges: 500,
  amenities: [],
  openingDate: '',
  notes: '',
  internalRemarks: '',
  coverImage: '',
  galleryImages: [],
});
