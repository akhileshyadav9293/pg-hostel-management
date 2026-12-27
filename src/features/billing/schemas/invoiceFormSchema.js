import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date');

export const invoiceFormSchema = z.object({
  residentId: z.string().min(1, 'Select a resident'),
  residentName: z.string().min(1),
  invoiceType: z.string().min(1),
  invoiceDate: date,
  periodStart: date,
  periodEnd: date,
  dueDate: date,
  notes: z.string().default(''),
  discount: z.coerce.number().nonnegative('Discount cannot be negative').default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  lineItems: z.array(z.object({
    id: z.string().optional(),
    description: z.string().trim().min(1, 'Description is required'),
    type: z.string().min(1),
    quantity: z.coerce.number().positive('Quantity must be greater than zero'),
    unitPrice: z.coerce.number().nonnegative('Unit price cannot be negative'),
    amount: z.coerce.number().nonnegative().optional(),
    sourceType: z.string().default('Manual'),
    sourceId: z.string().default(''),
  })).min(1, 'Add at least one line item'),
}).refine((values) => values.periodEnd >= values.periodStart, {
  message: 'Billing end date cannot be before the start date',
  path: ['periodEnd'],
}).refine((values) => values.dueDate >= values.invoiceDate, {
  message: 'Due date cannot be before invoice date',
  path: ['dueDate'],
});
