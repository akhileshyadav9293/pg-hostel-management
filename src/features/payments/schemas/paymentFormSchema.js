import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date');

export const paymentFormSchema = z.object({
  residentId: z.string().min(1, 'Select a resident'),
  invoiceId: z.string().default(''),
  category: z.string().min(1, 'Select a category'),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  paymentDate: date,
  paymentTime: z.string().default('10:00'),
  paymentMethod: z.string().min(1),
  transactionReference: z.string().default(''),
  bankName: z.string().default(''),
  chequeNumber: z.string().default(''),
  chequeDate: z.string().default(''),
  upiReference: z.string().default(''),
  accountReference: z.string().default(''),
  notes: z.string().default(''),
  collectedBy: z.string().min(1, 'Collected by is required'),
  allocationAmount: z.coerce.number().nonnegative().default(0),
}).superRefine((values, context) => {
  if (values.paymentMethod !== 'Cash' && !values.transactionReference && !values.upiReference && !values.chequeNumber) {
    context.addIssue({ code: 'custom', path: ['transactionReference'], message: 'A transaction or method reference is required' });
  }
});
