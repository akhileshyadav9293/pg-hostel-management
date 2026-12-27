import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { useBillingDomain } from '../hooks/useBillingDomain';
import { invoiceFormSchema } from '../schemas/invoiceFormSchema';
import { useBillingStore } from '../store/billingStore';
import { calculateInvoiceTotals } from '../utils/billingCalculations';

const itemTypes = ['Monthly Rent', 'Prorated Rent', 'Additional Charge', 'Recurring Charge', 'Late Fee', 'Adjustment', 'Deposit'];

function monthBoundary(value, end = false) {
  const date = new Date(`${value}-01T00:00:00Z`);
  if (end) date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.toISOString().slice(0, 10);
}

export function InvoiceForm({ invoice }) {
  const navigate = useNavigate();
  const domain = useBillingDomain();
  const addInvoice = useBillingStore((state) => state.addInvoice);
  const updateInvoice = useBillingStore((state) => state.updateInvoice);
  const issueInvoice = useBillingStore((state) => state.issueInvoice);
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const defaultDueDate = new Date(`${today}T00:00:00Z`);
  defaultDueDate.setUTCDate(defaultDueDate.getUTCDate() + 7);
  const initialItems = invoice?.lineItems?.length ? invoice.lineItems : [{
    type: 'Monthly Rent',
    description: 'Monthly rent',
    quantity: 1,
    unitPrice: 0,
    sourceType: 'Manual',
    sourceId: '',
    recurringRuleId: '',
    chargeCode: '',
    status: 'Active',
  }];
  const form = useForm({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      residentId: invoice?.residentId ?? '',
      residentName: invoice?.residentName ?? '',
      invoiceType: invoice?.lineItems?.[0]?.type ?? 'Monthly Rent',
      invoiceDate: invoice?.invoiceDate ?? today,
      periodStart: invoice?.periodStart ?? monthBoundary(month),
      periodEnd: invoice?.periodEnd ?? monthBoundary(month, true),
      dueDate: invoice?.dueDate ?? defaultDueDate.toISOString().slice(0, 10),
      discount: invoice?.discount ?? 0,
      taxRate: invoice?.taxRate ?? domain.settings.defaultTaxRate,
      notes: invoice?.notes ?? '',
      lineItems: initialItems,
    },
  });
  const itemsForm = useFieldArray({
    control: form.control,
    name: 'lineItems',
    keyName: 'formId',
  });
  const currentItems = itemsForm.fields.map((item, index) => {
    const values = form.watch(`lineItems.${index}`);
    return { ...item, ...values };
  });
  const totals = calculateInvoiceTotals(currentItems, {
    discount: form.watch('discount'),
    taxRate: form.watch('taxRate'),
    taxMode: domain.settings.taxMode,
  });
  const resident = domain.residents.find((item) => item.id === form.watch('residentId'));
  const allocation = domain.roomDomain.allocations.find((item) => item.residentId === resident?.id && item.status === 'Active')
    ?? domain.roomDomain.allocations.find((item) => item.residentId === resident?.id);
  const selectResident = (residentId) => {
    const selected = domain.residents.find((item) => item.id === residentId);
    form.setValue('residentId', residentId);
    form.setValue('residentName', selected?.fullName ?? '');
    if (!invoice && selected?.monthlyRent) {
      form.setValue('lineItems.0.description', `${month} monthly rent`);
      form.setValue('lineItems.0.unitPrice', selected.monthlyRent);
      form.setValue('lineItems.0.quantity', 1);
    }
  };
  const submit = (values, issue = false) => {
    const normalizedItems = (values.lineItems ?? []).map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      amount: Number(item.quantity) * Number(item.unitPrice),
      sourceType: item.sourceType || 'Manual',
      sourceId: item.sourceId || '',
      recurringRuleId: '',
      chargeCode: '',
      status: 'Active',
    }));
    if (!normalizedItems.length) {
      toast.error('Add at least one invoice line item.');
      return;
    }
    const hierarchy = allocation ? {
      allocationId: allocation.id,
      propertyId: allocation.propertyId,
      buildingId: allocation.buildingId,
      floorId: allocation.floorId,
      roomId: allocation.roomId,
      bedId: allocation.bedId,
    } : {
      allocationId: invoice?.allocationId ?? '',
      propertyId: resident?.propertyId ?? invoice?.propertyId,
      buildingId: resident?.buildingId ?? '',
      floorId: resident?.floorId ?? '',
      roomId: resident?.roomId ?? '',
      bedId: resident?.bedId ?? '',
    };
    const payload = { ...values, ...hierarchy, lineItems: normalizedItems, invoiceNumber: invoice?.invoiceNumber ?? '', currency: 'INR', taxMode: domain.settings.taxMode };
    const result = invoice ? updateInvoice(invoice.id, payload) : addInvoice(payload);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (issue && !invoice) {
      const issued = issueInvoice(result.data.id);
      if (!issued.ok) toast.error(issued.error);
    }
    toast.success(invoice ? 'Invoice updated' : issue ? 'Invoice issued' : 'Invoice saved as draft');
    navigate(`/billing/invoices/${result.data.id}`);
  };
  return <form className="space-y-6" noValidate onSubmit={form.handleSubmit((values) => submit(values, false))}>
    <FormSection number="A" title="Resident Information">
      <FormField as={Select} className="sm:col-span-2" error={form.formState.errors.residentId?.message} label="Resident" required onChange={(event) => selectResident(event.target.value)} value={form.watch('residentId')}>
        <option value="">Select resident</option>
        {domain.residents.map((item) => <option key={item.id} value={item.id}>{item.fullName} · {item.residentId}</option>)}
      </FormField>
      {[['Resident ID', resident?.residentId], ['Mobile', resident?.mobile], ['Email', resident?.email], ['Property', domain.propertyMap[allocation?.propertyId ?? resident?.propertyId]?.name], ['Room / Bed', allocation ? `${domain.roomDomain.roomMap[allocation.roomId]?.number ?? '—'} / ${domain.roomDomain.beds.find((bed) => bed.id === allocation.bedId)?.number ?? '—'}` : '—'], ['Current rent', formatCurrency(resident?.monthlyRent ?? 0)]].map(([label, value]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-sm font-medium">{value || '—'}</p></div>)}
    </FormSection>
    <FormSection number="B" title="Billing Information">
      <FormField as={Select} label="Invoice Type" {...form.register('invoiceType')}>{itemTypes.slice(0, 6).map((item) => <option key={item}>{item}</option>)}</FormField>
      <FormField as={Input} error={form.formState.errors.invoiceDate?.message} label="Invoice Date" required type="date" {...form.register('invoiceDate')} />
      <FormField as={Input} error={form.formState.errors.periodStart?.message} label="Billing Start Date" required type="date" {...form.register('periodStart')} />
      <FormField as={Input} error={form.formState.errors.periodEnd?.message} label="Billing End Date" required type="date" {...form.register('periodEnd')} />
      <FormField as={Input} error={form.formState.errors.dueDate?.message} label="Due Date" required type="date" {...form.register('dueDate')} />
      <FormField as={Textarea} className="sm:col-span-2" label="Description / Notes" {...form.register('notes')} />
    </FormSection>
    <FormSection number="C" title="Invoice Line Items">
      <div className="space-y-4 sm:col-span-2">
        {itemsForm.fields.map((item, index) => <div className="grid gap-3 rounded-xl border border-border p-4 md:grid-cols-[1.2fr_2fr_.6fr_.9fr_.4fr]" key={item.formId}>
          <FormField as={Select} label="Category" {...form.register(`lineItems.${index}.type`)}>{itemTypes.map((type) => <option key={type}>{type}</option>)}</FormField>
          <FormField as={Input} label="Item / Description" required {...form.register(`lineItems.${index}.description`)} />
          <FormField as={Input} label="Quantity" min="0.01" step="0.01" type="number" {...form.register(`lineItems.${index}.quantity`, { valueAsNumber: true })} />
          <FormField as={Input} label="Unit Price" min="0" step="0.01" type="number" {...form.register(`lineItems.${index}.unitPrice`, { valueAsNumber: true })} />
          <Button aria-label="Remove line item" className="self-end" disabled={itemsForm.fields.length === 1} onClick={() => itemsForm.remove(index)} size="icon" type="button" variant="ghost"><Trash2 /></Button>
        </div>)}
        <Button onClick={() => itemsForm.append({ type: 'Additional Charge', description: '', quantity: 1, unitPrice: 0, sourceType: 'Manual', sourceId: '' })} type="button" variant="secondary"><Plus />Add line item</Button>
      </div>
    </FormSection>
    <FormSection number="D" title="Financial Summary">
      <FormField as={Input} error={form.formState.errors.discount?.message} label="Discount" min="0" step="0.01" type="number" {...form.register('discount', { valueAsNumber: true })} />
      <FormField as={Input} error={form.formState.errors.taxRate?.message} label="Tax Percentage" min="0" max="100" step="0.01" type="number" {...form.register('taxRate', { valueAsNumber: true })} />
      <Card className="p-5 sm:col-span-2"><dl className="grid gap-3 text-sm sm:grid-cols-3">{[['Subtotal', totals.subtotal], ['Discount', totals.discount], ['Tax', totals.taxAmount], ['Current charges', totals.totalAmount], ['Previously paid', 0], ['Balance due', totals.totalAmount]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-lg font-semibold">{formatCurrency(value)}</dd></div>)}</dl></Card>
    </FormSection>
    <Card className="flex flex-wrap justify-end gap-2 p-4"><Button onClick={() => navigate('/billing/invoices')} type="button" variant="ghost">Cancel</Button><Button disabled={form.formState.isSubmitting} type="submit" variant="secondary">Save Draft</Button>{!invoice ? <Button onClick={form.handleSubmit((values) => submit(values, true))} type="button">Create & Issue</Button> : null}</Card>
  </form>;
}
