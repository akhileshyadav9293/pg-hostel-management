import { FormField } from '@/components/forms/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

export function PaymentMethodSelector({ form, methods }) {
  const method = form.watch('paymentMethod');
  return <div className="grid gap-4 sm:grid-cols-2">
    <FormField as={Select} label="Payment Method" required {...form.register('paymentMethod')}>{methods.map((item) => <option key={item.name ?? item} value={item.name ?? item}>{item.name ?? item}</option>)}</FormField>
    {method !== 'Cash' ? <FormField as={Input} error={form.formState.errors.transactionReference?.message} label={method === 'Cheque' ? 'Cheque Reference' : 'Transaction Reference'} {...form.register('transactionReference')} /> : <FormField as={Input} label="Cash Received" min="0" type="number" value={Number(form.watch('amount')) || 0} readOnly />}
    {['Bank Transfer', 'NEFT', 'IMPS', 'RTGS', 'Cheque'].includes(method) ? <FormField as={Input} label="Bank Name" {...form.register('bankName')} /> : null}
    {method === 'Cheque' ? <><FormField as={Input} error={form.formState.errors.chequeNumber?.message} label="Cheque Number" required {...form.register('chequeNumber')} /><FormField as={Input} label="Cheque Date" type="date" {...form.register('chequeDate')} /></> : null}
    {method === 'UPI' ? <FormField as={Input} error={form.formState.errors.upiReference?.message} label="UPI Reference" {...form.register('upiReference')} /> : null}
    {['Bank Transfer', 'NEFT', 'IMPS', 'RTGS'].includes(method) ? <FormField as={Input} label="Account Reference (masked)" {...form.register('accountReference')} /> : null}
    <FormField as={Textarea} className="sm:col-span-2" label={method === 'Cash' ? 'Cash Remarks' : 'Payment Notes'} {...form.register('notes')} />
  </div>;
}
