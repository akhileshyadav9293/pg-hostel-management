import { Save } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';

import { PaymentsNav } from '../components/PaymentsNav';
import { usePaymentDomain } from '../hooks/usePaymentDomain';

export function PaymentSettingsPage() {
  const domain = usePaymentDomain();
  const [values, setValues] = useState({ ...domain.settings });
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    const result = domain.updatePaymentSettings(values);
    if (!result.ok) toast.error(result.error); else toast.success('Payment settings saved');
  };
  return <div className="mx-auto max-w-5xl space-y-6"><PaymentsNav /><PageHeader description="Configure IDs, receipts, methods, approvals and organization details." title="Payment Settings" /><form className="space-y-6" onSubmit={submit}><FormSection number="A" title="Numbering & Currency"><Field label="Payment ID Prefix"><Input onChange={(event) => change('paymentPrefix', event.target.value)} value={values.paymentPrefix} /></Field><Field label="Receipt Prefix"><Input onChange={(event) => change('receiptPrefix', event.target.value)} value={values.receiptPrefix} /></Field><Field label="Deposit ID Prefix"><Input onChange={(event) => change('depositPrefix', event.target.value)} value={values.depositPrefix} /></Field><Field label="Refund ID Prefix"><Input onChange={(event) => change('refundPrefix', event.target.value)} value={values.refundPrefix} /></Field><Field label="Starting Receipt Number"><Input min="1" onChange={(event) => change('receiptSequence', Number(event.target.value))} type="number" value={values.receiptSequence} /></Field><Field label="Currency"><Input disabled value={`${values.currencySymbol} · ${values.currency}`} /></Field></FormSection><FormSection number="B" title="Payment Methods & Categories"><Field className="sm:col-span-2" label="Payment Methods (comma separated)"><Textarea onChange={(event) => change('paymentMethods', event.target.value.split(',').map((name) => name.trim()).filter(Boolean))} value={(values.paymentMethods ?? []).map((item) => item.name ?? item).join(', ')} /></Field><Field className="sm:col-span-2" label="Payment Categories (comma separated)"><Textarea onChange={(event) => change('paymentCategories', event.target.value.split(',').map((name) => name.trim()).filter(Boolean))} value={(values.paymentCategories ?? []).map((item) => item.name ?? item).join(', ')} /></Field><p className="text-xs text-muted-foreground sm:col-span-2">Security Deposit is always classified as a refundable liability and is excluded from rental income.</p></FormSection><FormSection number="C" title="Approval Controls"><label className="flex items-center gap-2 text-sm"><input checked={values.refundApprovalRequired} onChange={(event) => change('refundApprovalRequired', event.target.checked)} type="checkbox" />Refund approval required</label><label className="flex items-center gap-2 text-sm"><input checked={values.deductionApprovalRequired} onChange={(event) => change('deductionApprovalRequired', event.target.checked)} type="checkbox" />Deposit deduction approval required</label></FormSection><FormSection number="D" title="Receipt Organization Details"><Field label="Organization Name"><Input onChange={(event) => change('organizationName', event.target.value)} value={values.organizationName} /></Field><Field label="Contact Number"><Input onChange={(event) => change('contactNumber', event.target.value)} value={values.contactNumber} /></Field><Field label="Organization Address"><Textarea onChange={(event) => change('organizationAddress', event.target.value)} value={values.organizationAddress} /></Field><Field label="Receipt Footer"><Textarea onChange={(event) => change('receiptFooter', event.target.value)} value={values.receiptFooter} /></Field><Field className="sm:col-span-2" label="Receipt Terms"><Textarea onChange={(event) => change('receiptTerms', event.target.value)} value={values.receiptTerms} /></Field></FormSection><Card className="flex justify-end p-4"><Button type="submit"><Save />Save Payment Settings</Button></Card></form></div>;
}

function Field({ label, className, children }) {
  return <label className={`space-y-2 text-sm font-medium ${className ?? ''}`}>{label}{children}</label>;
}
