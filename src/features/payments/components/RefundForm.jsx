import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { usePaymentDomain } from '../hooks/usePaymentDomain';

export function RefundForm() {
  const domain = usePaymentDomain();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [depositId, setDepositId] = useState(params.get('deposit') ?? '');
  const deposit = domain.getDepositById(depositId);
  const [form, setForm] = useState({ amount: 0, paymentMethod: 'Bank Transfer', reference: '', refundDate: new Date().toISOString().slice(0, 10), reason: 'Security deposit settlement', notes: '' });
  const available = deposit ? domain.calculateRefundableAmount(deposit.id) : 0;
  const collections = deposit ? domain.depositCollections.filter((item) => item.depositId === deposit.id && item.status === 'Collected').reduce((sum, item) => sum + item.amount, 0) : 0;
  const deductions = deposit ? domain.depositDeductions.filter((item) => item.depositId === deposit.id && item.status === 'Approved').reduce((sum, item) => sum + item.amount, 0) : 0;
  const completed = deposit ? domain.refunds.filter((item) => item.depositId === deposit.id && item.status === 'Completed').reduce((sum, item) => sum + item.amount, 0) : 0;
  const submit = (event) => {
    event.preventDefault();
    if (!deposit) return toast.error('Select a security deposit.');
    if (Number(form.amount) <= 0 || Number(form.amount) > available) return toast.error('Requested refund must be within the available balance.');
    const result = domain.createRefund({ ...form, depositId, status: 'Pending' });
    if (!result.ok) return toast.error(result.error);
    toast.success('Refund request created');
    navigate(`/payments/refunds/${result.data.id}`);
  };
  return <form className="space-y-6" onSubmit={submit}><FormSection number="A" title="Deposit Selection"><label className="space-y-2 text-sm font-medium sm:col-span-2">Deposit<Select onChange={(event) => setDepositId(event.target.value)} value={depositId}><option value="">Select deposit</option>{domain.securityDeposits.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.residentName} · Available {formatCurrency(domain.calculateRefundableAmount(item.id))}</option>)}</Select></label>{deposit ? <><Summary label="Resident" value={deposit.residentName} /><Summary label="Original / Additional Collections" value={formatCurrency(collections)} /><Summary label="Approved Deductions" value={formatCurrency(deductions)} /><Summary label="Previously Refunded" value={formatCurrency(completed)} /><Summary label="Available Refundable" value={formatCurrency(available)} /></> : null}</FormSection><FormSection number="B" title="Refund Request"><label className="space-y-2 text-sm font-medium">Requested Amount<Input min="0.01" max={available} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} required type="number" value={form.amount} /></label><label className="space-y-2 text-sm font-medium">Refund Method<Select onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} value={form.paymentMethod}>{domain.settings.paymentMethods.map((item) => <option key={item}>{item}</option>)}</Select></label><label className="space-y-2 text-sm font-medium">Refund Reference<Input onChange={(event) => setForm({ ...form, reference: event.target.value })} value={form.reference} /></label><label className="space-y-2 text-sm font-medium">Request Date<Input onChange={(event) => setForm({ ...form, refundDate: event.target.value })} type="date" value={form.refundDate} /></label><label className="space-y-2 text-sm font-medium sm:col-span-2">Refund Reason<Textarea onChange={(event) => setForm({ ...form, reason: event.target.value })} required value={form.reason} /></label><label className="space-y-2 text-sm font-medium sm:col-span-2">Notes<Textarea onChange={(event) => setForm({ ...form, notes: event.target.value })} value={form.notes} /></label></FormSection><Card className="p-5"><div className="grid gap-3 sm:grid-cols-4"><Summary label="Initial + additional" value={formatCurrency(collections)} /><Summary label="Approved deductions" value={`− ${formatCurrency(deductions)}`} /><Summary label="Completed refunds" value={`− ${formatCurrency(completed)}`} /><Summary label="Refundable balance" value={formatCurrency(available)} /></div><p className="mt-4 text-xs text-muted-foreground">This creates a local demo request. No real money is transferred.</p></Card><Card className="flex justify-end gap-2 p-4"><Button onClick={() => navigate('/payments/refunds')} type="button" variant="ghost">Cancel</Button><Button disabled={!deposit || Number(form.amount) <= 0} type="submit">Create Refund Request</Button></Card></form>;
}

function Summary({ label, value }) {
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-semibold">{value}</p></div>;
}
