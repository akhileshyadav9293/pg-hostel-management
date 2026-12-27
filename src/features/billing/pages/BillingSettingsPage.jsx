import { ImagePlus, Save } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';

export function BillingSettingsPage() {
  const domain = useBillingDomain();
  const [values, setValues] = useState({
    currency: 'INR',
    billingCycle: 'Monthly',
    defaultDueDay: domain.settings.defaultDueDay,
    invoicePrefix: domain.settings.invoicePrefix,
    invoiceSequence: domain.settings.invoiceSequence,
    defaultGracePeriodDays: domain.settings.defaultGracePeriodDays,
    prorationMethod: domain.settings.prorationMethod,
    businessName: domain.settings.businessName ?? 'Haven PG & Hostel Management',
    businessAddress: domain.settings.businessAddress ?? 'Vijay Nagar, Indore, Madhya Pradesh',
    contactNumber: domain.settings.contactNumber ?? '+91 98765 43210',
    businessEmail: domain.settings.businessEmail ?? 'billing@havenhostels.demo',
    invoiceFooter: domain.settings.invoiceFooter ?? 'Thank you for choosing Haven.',
    termsAndConditions: domain.settings.termsAndConditions ?? 'Rent is due on the stated due date. Charges and late fees follow the applicable property policy.',
    taxEnabled: false,
    taxName: 'GST',
    defaultTaxRate: domain.settings.defaultTaxRate,
    taxMode: 'Exclusive',
    defaultLateFeeType: 'Flat',
    lateFeeAmount: 100,
    lateFeeMaxAmount: 1000,
  });
  const [logo, setLogo] = useState('');
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const save = (event) => {
    event.preventDefault();
    const result = domain.updateSettings({ ...values, logo });
    if (!result.ok) toast.error(result.error); else toast.success('Billing settings saved');
  };
  return <div className="mx-auto max-w-5xl space-y-6"><BillingNav /><PageHeader description="Configure invoice identity, billing cycles, proration, tax and default late fees." title="Billing Settings" /><form className="space-y-6" onSubmit={save}><FormSection description="INR is the fixed currency for this frontend module." number="A" title="General Settings"><Field label="Currency"><Input disabled value="INR" /></Field><Field label="Billing Cycle"><Select onChange={(event) => update('billingCycle', event.target.value)} value={values.billingCycle}><option>Monthly</option><option>Quarterly</option></Select></Field><Field label="Default Rent Due Day"><Input max="28" min="1" onChange={(event) => update('defaultDueDay', Number(event.target.value))} type="number" value={values.defaultDueDay} /></Field><Field label="Invoice Prefix"><Input onChange={(event) => update('invoicePrefix', event.target.value)} value={values.invoicePrefix} /></Field><Field label="Next Invoice Sequence"><Input min="1" onChange={(event) => update('invoiceSequence', Number(event.target.value))} type="number" value={values.invoiceSequence} /></Field><Field label="Default Grace Period"><Input min="0" onChange={(event) => update('defaultGracePeriodDays', Number(event.target.value))} type="number" value={values.defaultGracePeriodDays} /></Field><Field label="Proration Method"><Select onChange={(event) => update('prorationMethod', event.target.value)} value={values.prorationMethod}><option value="full-month">Full Month</option><option value="calendar-days">Actual Calendar Days</option><option value="fixed-30">Fixed 30-Day Month</option></Select></Field></FormSection><FormSection number="B" title="Invoice Settings"><Field label="Business Name"><Input onChange={(event) => update('businessName', event.target.value)} value={values.businessName} /></Field><Field label="Contact Number"><Input onChange={(event) => update('contactNumber', event.target.value)} value={values.contactNumber} /></Field><Field label="Email Address"><Input onChange={(event) => update('businessEmail', event.target.value)} type="email" value={values.businessEmail} /></Field><Field label="Business Address"><Textarea onChange={(event) => update('businessAddress', event.target.value)} value={values.businessAddress} /></Field><Field label="Logo Preview"><label className="flex h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed border-input bg-muted/30 text-sm text-muted-foreground">{logo ? <img alt="Business logo preview" className="max-h-20 max-w-full" src={logo} /> : <span className="flex items-center gap-2"><ImagePlus />Choose local image</span>}<input accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (!file.type.startsWith('image/')) return toast.error('Select an image file'); if (file.size > 2 * 1024 * 1024) return toast.error('Logo must be 2 MB or smaller'); const reader = new FileReader(); reader.onload = () => setLogo(String(reader.result)); reader.readAsDataURL(file); }} type="file" /></label></Field><Field label="Invoice Footer"><Textarea onChange={(event) => update('invoiceFooter', event.target.value)} value={values.invoiceFooter} /></Field><Field className="sm:col-span-2" label="Terms and Conditions"><Textarea onChange={(event) => update('termsAndConditions', event.target.value)} value={values.termsAndConditions} /></Field></FormSection><FormSection description="Tax is disabled by default. Enabling it applies only to newly created invoices." number="C" title="Tax Settings"><label className="flex items-center gap-2 text-sm sm:col-span-2"><input checked={values.taxEnabled} onChange={(event) => update('taxEnabled', event.target.checked)} type="checkbox" />Enable tax</label><Field label="Tax Name"><Input disabled={!values.taxEnabled} onChange={(event) => update('taxName', event.target.value)} value={values.taxName} /></Field><Field label="Tax Percentage"><Input disabled={!values.taxEnabled} max="100" min="0" onChange={(event) => update('defaultTaxRate', Number(event.target.value))} type="number" value={values.defaultTaxRate} /></Field><Field label="Tax Mode"><Select disabled={!values.taxEnabled} onChange={(event) => update('taxMode', event.target.value)} value={values.taxMode}><option>Exclusive</option><option>Inclusive</option></Select></Field></FormSection><FormSection number="D" title="Late Fee Defaults"><Field label="Default Type"><Select onChange={(event) => update('defaultLateFeeType', event.target.value)} value={values.defaultLateFeeType}><option>Flat</option><option>Percentage</option><option>Per Day</option></Select></Field><Field label="Grace Period"><Input min="0" onChange={(event) => update('defaultGracePeriodDays', Number(event.target.value))} type="number" value={values.defaultGracePeriodDays} /></Field><Field label="Per-day / Fixed Amount"><Input min="0" onChange={(event) => update('lateFeeAmount', Number(event.target.value))} type="number" value={values.lateFeeAmount} /></Field><Field label="Maximum Amount"><Input min="0" onChange={(event) => update('lateFeeMaxAmount', Number(event.target.value))} type="number" value={values.lateFeeMaxAmount} /></Field></FormSection><Card className="flex justify-end p-4"><Button type="submit"><Save />Save Billing Settings</Button></Card></form></div>;
}

function Field({ label, children, className }) {
  return <label className={`space-y-2 text-sm font-medium ${className ?? ''}`}>{label}{children}</label>;
}
