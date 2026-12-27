import { z } from 'zod';

import {
  BLOOD_GROUPS,
  DOCUMENT_TYPES,
  GENDERS,
  NOTE_CATEGORIES,
  OCCUPATIONS,
  REFERENCE_SOURCES,
  RESIDENT_STATUSES,
  STAY_TYPES,
} from '../utils/residentConstants';

const id = z.string().trim().min(1, 'ID is required');
const timestamp = z.string().trim().min(1, 'Timestamp is required');
const phone = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');
const optionalPhone = z.string().trim().refine(
  (value) => !value || /^[6-9]\d{9}$/.test(value),
  'Enter a valid 10-digit mobile number',
);
const optionalDate = z.string().trim().refine(
  (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
  'Use a valid YYYY-MM-DD date',
);

export const residentDocumentSchema = z.object({
  id,
  name: z.string().trim().min(1, 'Document name is required').max(160),
  type: z.string().trim().min(1, 'Document type is required').max(120),
  category: z.enum(DOCUMENT_TYPES).default('Other'),
  size: z.coerce.number().int().min(0).default(0),
  uploadedAt: timestamp,
  uploadedBy: z.string().trim().min(1).max(120).default('Property Manager'),
  url: z.string().trim().default(''),
  demo: z.boolean().default(false),
});

export const residentNoteSchema = z.object({
  id,
  title: z.string().trim().min(1, 'Note title is required').max(120),
  text: z.string().trim().min(1, 'Description is required').max(1000),
  category: z.enum(NOTE_CATEGORIES).default('General'),
  createdAt: timestamp,
  updatedAt: timestamp.optional(),
  createdBy: z.string().trim().min(1).max(120).default('Property Manager'),
});

export const residentActivitySchema = z.object({
  id,
  residentId: id.optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(500),
  type: z.enum(['created', 'updated', 'status', 'assigned', 'changed-bed', 'released', 'document', 'note']),
  previousValue: z.string().trim().default(''),
  newValue: z.string().trim().default(''),
  propertyId: z.string().trim().default(''),
  buildingId: z.string().trim().default(''),
  roomId: z.string().trim().default(''),
  bedId: z.string().trim().default(''),
  notes: z.string().trim().max(500).default(''),
  at: timestamp,
  by: z.string().trim().min(1).max(120).default('Property Manager'),
});

const baseResidentFields = {
  residentId: z.string().trim().min(1, 'Resident ID is required'),
  profilePhoto: z.string().default(''),
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  gender: z.enum(GENDERS).default('Prefer Not to Say'),
  dateOfBirth: optionalDate.default(''),
  maritalStatus: z.enum(['Single', 'Married', 'Other', 'Prefer Not to Say']).default('Single'),
  bloodGroup: z.enum(BLOOD_GROUPS).or(z.literal('')).default(''),
  nationality: z.string().trim().max(80).default('Indian'),
  mobile: phone,
  alternateMobile: optionalPhone.default(''),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')).default(''),
  whatsappNumber: optionalPhone.default(''),
  identityDocumentType: z.enum(['Aadhaar Card', 'PAN Card', 'Passport', 'Driving Licence', 'Voter ID', 'Other']).default('Aadhaar Card'),
  identityDocumentNumber: z.string().trim().max(40).default(''),
  aadhaarNumber: z.string().trim().refine(
    (value) => !value || /^\d{12}$/.test(value),
    'Aadhaar number must contain 12 digits',
  ).default(''),
  panNumber: z.string().trim().refine(
    (value) => !value || /^[A-Z]{5}\d{4}[A-Z]$/.test(value),
    'Enter a valid PAN number',
  ).default(''),
  currentAddressLine1: z.string().trim().max(160).default(''),
  currentAddressLine2: z.string().trim().max(160).default(''),
  currentCity: z.string().trim().max(80).default(''),
  currentState: z.string().trim().max(80).default(''),
  currentCountry: z.string().trim().max(80).default('India'),
  currentPincode: z.string().trim().refine((value) => !value || /^[1-9]\d{5}$/.test(value), 'Enter a valid PIN code').default(''),
  sameAsCurrentAddress: z.boolean().default(true),
  permanentAddressLine1: z.string().trim().max(160).default(''),
  permanentAddressLine2: z.string().trim().max(160).default(''),
  permanentCity: z.string().trim().max(80).default(''),
  permanentState: z.string().trim().max(80).default(''),
  permanentCountry: z.string().trim().max(80).default('India'),
  permanentPincode: z.string().trim().refine((value) => !value || /^[1-9]\d{5}$/.test(value), 'Enter a valid PIN code').default(''),
  guardianName: z.string().trim().max(120).default(''),
  guardianRelationship: z.string().trim().max(80).default(''),
  guardianMobile: optionalPhone.default(''),
  guardianAlternateMobile: optionalPhone.default(''),
  guardianEmail: z.string().trim().email('Enter a valid guardian email').or(z.literal('')).default(''),
  guardianAddress: z.string().trim().max(300).default(''),
  emergencyContactName: z.string().trim().max(120).default(''),
  emergencyRelationship: z.string().trim().max(80).default(''),
  emergencyMobile: optionalPhone.default(''),
  emergencyAlternateMobile: optionalPhone.default(''),
  occupationType: z.enum(OCCUPATIONS).default('Employee'),
  companyOrCollege: z.string().trim().max(160).default(''),
  designationOrCourse: z.string().trim().max(160).default(''),
  workOrCollegeAddress: z.string().trim().max(300).default(''),
  workOrCollegeContact: optionalPhone.default(''),
  propertyId: z.string().trim().default(''),
  buildingId: z.string().trim().default(''),
  floorId: z.string().trim().default(''),
  roomId: z.string().trim().default(''),
  bedId: z.string().trim().default(''),
  checkInDate: optionalDate.default(''),
  expectedCheckOutDate: optionalDate.default(''),
  monthlyRent: z.coerce.number().min(0).default(0),
  securityDeposit: z.coerce.number().min(0).default(0),
  bookingAmount: z.coerce.number().min(0).default(0),
  rentDueDate: z.coerce.number().int().min(1).max(28).default(5),
  stayType: z.enum(STAY_TYPES).default('Monthly'),
  status: z.enum(RESIDENT_STATUSES).default('Active'),
  residentNotes: z.string().trim().max(1000).default(''),
  specialInstructions: z.string().trim().max(1000).default(''),
  internalRemarks: z.string().trim().max(1000).default(''),
  referenceSource: z.enum(REFERENCE_SOURCES).default('Walk-in'),
};

export const residentSchema = z.object({
  id,
  ...baseResidentFields,
  notes: z.array(residentNoteSchema).default([]),
  documents: z.array(residentDocumentSchema).default([]),
  activities: z.array(residentActivitySchema).default([]),
  createdAt: timestamp,
  updatedAt: timestamp,
}).superRefine((resident, context) => {
  if (resident.status !== 'Enquiry' && resident.status !== 'Checked Out' && resident.status !== 'Inactive' && resident.status !== 'Blacklisted' && !resident.checkInDate) {
    context.addIssue({ code: 'custom', path: ['checkInDate'], message: 'Check-in date is required for an allocated resident' });
  }
  if (resident.expectedCheckOutDate && resident.checkInDate && resident.expectedCheckOutDate < resident.checkInDate) {
    context.addIssue({ code: 'custom', path: ['expectedCheckOutDate'], message: 'Expected check-out cannot be before check-in' });
  }
  if (['Active', 'Notice Period', 'Reserved'].includes(resident.status) && !resident.bedId) {
    context.addIssue({ code: 'custom', path: ['bedId'], message: 'Select an eligible bed for this resident status' });
  }
});

export const residentInputSchema = z.object({
  ...baseResidentFields,
  notes: z.array(residentNoteSchema).optional(),
  documents: z.array(residentDocumentSchema).optional(),
  activities: z.array(residentActivitySchema).optional(),
}).superRefine((resident, context) => {
  if (['Active', 'Notice Period', 'Reserved'].includes(resident.status) && !resident.bedId) {
    context.addIssue({ code: 'custom', path: ['bedId'], message: 'Select an eligible bed for this resident status' });
  }
  if (resident.expectedCheckOutDate && resident.checkInDate && resident.expectedCheckOutDate < resident.checkInDate) {
    context.addIssue({ code: 'custom', path: ['expectedCheckOutDate'], message: 'Expected check-out cannot be before check-in' });
  }
});

export const residentNoteInputSchema = residentNoteSchema.omit({ id: true, createdAt: true, updatedAt: true, createdBy: true });
export const residentDocumentInputSchema = residentDocumentSchema.omit({ id: true, uploadedAt: true, uploadedBy: true });
export const assignmentFormSchema = z.object({
  propertyId: z.string().min(1, 'Property is required'),
  buildingId: z.string().min(1, 'Building is required'),
  floorId: z.string().min(1, 'Floor is required'),
  roomId: z.string().min(1, 'Room is required'),
  bedId: z.string().min(1, 'Bed is required'),
  allocationDate: z.string().min(1, 'Allocation date is required'),
  expectedVacatingDate: optionalDate.default(''),
  monthlyRent: z.coerce.number().min(0),
  securityDeposit: z.coerce.number().min(0),
  reason: z.string().trim().max(500).default(''),
});

export const residentFormSchema = residentInputSchema;
export const DOCUMENT_CATEGORIES = DOCUMENT_TYPES;
export { RESIDENT_STATUSES };
export default residentSchema;
