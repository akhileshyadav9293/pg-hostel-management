import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { FormSection } from '@/features/properties/components/FormSection';

import { usePaymentDomain } from '../hooks/usePaymentDomain';
import { paymentFormSchema } from '../schemas/paymentFormSchema';
import { PaymentMethodSelector } from './PaymentMethodSelector';

export function PaymentForm({ payment }) {
  const domain = usePaymentDomain();
  const navigate = useNavigate();
  const submissionId = useRef(payment?.submissionId || `payment-form-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const [allocationRows, setAllocationRows] = useState([]);
  const today = new Date().toISOString().slice(0, 10);
  const form = useForm({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      residentId: payment?.residentId ?? '',
      invoiceId: payment?.invoiceId ?? '',
      category: payment?.category ?? 'Monthly Rent',
      amount: payment?.amount ?? 0,
      allocationAmount: 0,
      paymentDate: payment?.paymentDate ?? today,
      paymentTime: '10:00',
      paymentMethod: payment?.paymentMethod ?? 'UPI',
      transactionReference: payment?.transactionReference ?? '',
      bankName: payment?.bankName ?? '',
      chequeNumber: payment?.chequeNumber ?? '',
      chequeDate: payment?.chequeDate ?? '',
      upiReference: payment?.upiReference ?? '',
      accountReference: payment?.accountReference ?? '',
      notes: payment?.notes ?? '',
      collectedBy: payment?.collectedBy ?? 'Property Manager',
    },
  });
  const resident = domain.residentMap[form.watch('residentId')];
  const allocation = domain.roomDomain.allocations.find((item) => item.residentId === resident?.id && item.status === 'Active') ?? domain.roomDomain.allocations.find((item) => item.residentId === resident?.id);
  const invoiceOptions = domain.invoices.filter((invoice) => invoice.residentId === resident?.id && invoice.balance > 0 && !['Draft', 'Cancelled', 'Voided'].includes(invoice.status));
  const invoice = invoiceOptions.find((item) => item.id === form.watch('invoiceId'));
  const selectResident = (id) => {
    form.setValue('residentId', id);
    form.setValue('invoiceId', '');
    form.setValue('amount', 0);
    form.setValue('allocationAmount', 0);
  };
  const selectInvoice = (id) => {
    form.setValue('invoiceId', id);
    const selected = invoiceOptions.find((item) => item.id === id);
    if (selected) {
      form.setValue('category', selected.lineItems.some((item) => item.type.includes('Rent')) ? 'Monthly Rent' : 'Other Charges');
      form.setValue('amount', selected.balance);
      form.setValue('allocationAmount', selected.balance);
      setAllocationRows([{ invoiceId: selected.id, amount: selected.balance }]);
    }
  };
  const submit = form.handleSubmit((values) => {
    const allocationTotal = allocationRows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    if (allocationTotal > values.amount) return toast.error('Total allocation cannot exceed payment amount.');
    for (const row of allocationRows) {
      const target = invoiceOptions.find((item) => item.id === row.invoiceId);
      if (!target || Number(row.amount) > target.balance) return toast.error('An allocation exceeds its invoice balance.');
    }
    const payload = {
      ...values,
      submissionId: submissionId.current,
      residentName: resident?.fullName,
      residentCode: resident?.residentId,
      mobile: resident?.mobile,
      propertyId: allocation?.propertyId ?? resident?.propertyId,
      buildingId: allocation?.buildingId ?? resident?.buildingId ?? '',
      floorId: allocation?.floorId ?? resident?.floorId ?? '',
      roomId: allocation?.roomId ?? resident?.roomId ?? '',
      bedId: allocation?.bedId ?? resident?.bedId ?? '',
      allocationId: allocation?.id ?? '',
      status: 'Completed',
      reference: values.upiReference || values.transactionReference || values.chequeNumber,
      allocations: allocationRows.filter((item) => item.invoiceId && Number(item.amount) > 0),
    };
    if (values.category === 'Security Deposit') {
      const existingDeposit = domain.securityDeposits.find((item) => item.allocationId === payload.allocationId && item.status !== 'Cancelled');
      if (payload.allocations.length) return toast.error('Security deposits cannot be allocated against rent invoices.');
      const depositResult = domain.collectSecurityDeposit({
        ...payload,
        depositType: existingDeposit ? 'Additional Security Deposit' : 'Standard Security Deposit',
        depositDate: values.paymentDate,
        collectionDate: values.paymentDate,
        expectedAmount: values.amount,
      });
      if (!depositResult.ok) return toast.error(depositResult.error);
      toast.success('Security deposit collected and receipt generated');
      navigate(`/payments/security-deposits/${depositResult.data.deposit.id}`);
      return;
    }
    const result = payment ? domain.updatePayment(payment.id, payload) : domain.addPayment(payload);
    if (!result.ok) return toast.error(result.error);
    toast.success(payment ? 'Payment updated' : 'Payment recorded');
    navigate(`/payments/${result.data.id}`);
  });
  return <form className="space-y-6" noValidate onSubmit={submit}>
    <FormSection number="A" title="Resident Information">
      <FormField as={Select} className="sm:col-span-2" error={form.formState.errors.residentId?.message} label="Resident" onChange={(event) => selectResident(event.target.value)} required value={form.watch('residentId')}><option value="">Search / select resident</option>{domain.residents.map((item) => <option key={item.id} value={item.id}>{item.fullName} · {item.residentId} · {item.mobile}</option>)}</FormField>
      {[['Resident ID', resident?.residentId], ['Mobile', resident?.mobile], ['Property', domain.propertyMap[allocation?.propertyId ?? resident?.propertyId]?.name], ['Building', domain.roomDomain.buildingMap[allocation?.buildingId]?.name], ['Room / Bed', `${domain.roomDomain.roomMap[allocation?.roomId]?.number ?? '—'} / ${domain.roomDomain.beds.find((bed) => bed.id === allocation?.bedId)?.number ?? '—'}`], ['Status', resident?.status]].map(([label, value]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-sm font-medium">{value || '—'}</p></div>)}
    </FormSection>
    <FormSection description="Invoice allocations update Step 08 balances. Leave the invoice empty for advance or non-invoice payments." number="B" title="Payment Against">
      <FormField as={Select} className="sm:col-span-2" label="Existing Invoice" onChange={(event) => selectInvoice(event.target.value)} value={form.watch('invoiceId')}><option value="">Advance / non-invoice payment</option>{invoiceOptions.map((item) => <option key={item.id} value={item.id}>{item.invoiceNumber} · {item.periodStart} · balance {formatCurrency(item.balance)}</option>)}</FormField>
      {invoice ? <Card className="p-4 sm:col-span-2"><dl className="grid gap-3 sm:grid-cols-3">{[['Invoice', invoice.invoiceNumber], ['Billing Period', `${invoice.periodStart} – ${invoice.periodEnd}`], ['Total', formatCurrency(invoice.totalAmount)], ['Previously Paid', formatCurrency(invoice.paidAmount)], ['Outstanding', formatCurrency(invoice.balance)], ['Due Date', invoice.dueDate]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl></Card> : <p className="text-sm text-muted-foreground sm:col-span-2">No invoice selected. The unallocated amount will remain as an advance-payment balance.</p>}
    </FormSection>
    <FormSection number="C" title="Payment Details">
      <FormField as={Select} error={form.formState.errors.category?.message} label="Payment Category" required {...form.register('category')}>{(domain.settings.paymentCategories ?? []).map((item) => <option key={item.name ?? item}>{item.name ?? item}</option>)}</FormField>
      <FormField as={Input} error={form.formState.errors.amount?.message} label="Payment Amount" min="0.01" required step="0.01" type="number" {...form.register('amount', { valueAsNumber: true })} />
      <FormField as={Input} error={form.formState.errors.paymentDate?.message} label="Payment Date" required type="date" {...form.register('paymentDate')} />
      <FormField as={Input} label="Payment Time" type="time" {...form.register('paymentTime')} />
      <FormField as={Input} label="Collected By" required {...form.register('collectedBy')} />
      <div className="sm:col-span-2"><PaymentMethodSelector form={form} methods={domain.settings.paymentMethods} /></div>
    </FormSection>
    <FormSection description="Allocation is validated against payment amount and current invoice balance." number="D" title="Payment Allocation">
      <div className="space-y-3 sm:col-span-2">{allocationRows.map((row, index) => <div className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[2fr_1fr_auto]" key={`${row.invoiceId}-${index}`}><Select aria-label={`Allocation invoice ${index + 1}`} onChange={(event) => setAllocationRows((items) => items.map((item, itemIndex) => itemIndex === index ? { invoiceId: event.target.value, amount: invoiceOptions.find((invoice) => invoice.id === event.target.value)?.balance ?? 0 } : item))} value={row.invoiceId}><option value="">Select invoice</option>{invoiceOptions.map((item) => <option key={item.id} value={item.id}>{item.invoiceNumber} · balance {formatCurrency(item.balance)}</option>)}</Select><Input aria-label={`Allocated amount ${index + 1}`} min="0" onChange={(event) => setAllocationRows((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, amount: Number(event.target.value) } : item))} step="0.01" type="number" value={row.amount} /><Button onClick={() => setAllocationRows((items) => items.filter((_, itemIndex) => itemIndex !== index))} type="button" variant="ghost">Remove</Button></div>)}<Button disabled={!invoiceOptions.length} onClick={() => setAllocationRows((items) => [...items, { invoiceId: '', amount: 0 }])} type="button" variant="secondary">Add Invoice Allocation</Button></div>
      <Card className="p-4 sm:col-span-2"><p className="text-xs text-muted-foreground">Unallocated advance</p><p className="mt-1 text-xl font-semibold">{formatCurrency(Math.max(0, Number(form.watch('amount') || 0) - allocationRows.reduce((sum, item) => sum + Number(item.amount || 0), 0)))}</p></Card>
    </FormSection>
    <Card className="flex flex-wrap justify-between gap-4 p-5"><div><p className="text-xs text-muted-foreground">Final collection amount</p><p className="text-2xl font-semibold">{formatCurrency(form.watch('amount'))}</p></div><div className="flex gap-2"><Button onClick={() => navigate('/payments/transactions')} type="button" variant="ghost">Cancel</Button><Button type="submit">{payment ? 'Save Changes' : 'Record Payment & Receipt'}</Button></div></Card>
  </form>;
}
