import { Calculator, Plus, Save } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { calculateLateFee } from '../utils/billingCalculations';

const today = new Date().toISOString().slice(0, 10);

export function LateFeesPage() {
  const domain = useBillingDomain();
  const [config, setConfig] = useState({ propertyId: domain.properties[0]?.id ?? '', name: 'Late payment fee', type: 'Flat', value: 100, gracePeriodDays: 3, maxAmount: 1000, frequency: 'One Time', active: true, dueDay: 5, notes: '' });
  const [invoiceId, setInvoiceId] = useState('');
  const [referenceDate, setReferenceDate] = useState(today);
  const [confirm, setConfirm] = useState(false);
  const eligibleInvoices = domain.invoices.filter((invoice) => invoice.balance > 0 && !['Draft', 'Cancelled', 'Voided', 'Paid'].includes(invoice.status));
  const invoice = eligibleInvoices.find((item) => item.id === invoiceId) ?? eligibleInvoices[0];
  const amount = useMemo(() => invoice ? calculateLateFee(invoice, config, referenceDate) : 0, [invoice, config, referenceDate]);
  const existing = invoice?.lineItems.some((item) => item.type === 'Late Fee' && item.status !== 'Cancelled');
  const save = () => {
    const current = domain.lateFeeConfigs.find((item) => item.propertyId === config.propertyId && item.active);
    const result = current ? domain.updateLateFeeConfig(current.id, config) : domain.addLateFeeConfig(config);
    if (!result.ok) toast.error(result.error); else toast.success('Late fee configuration saved');
  };
  const apply = () => {
    if (!invoice) return toast.error('Select an invoice');
    const current = domain.getLateFeeConfigForProperty(invoice.propertyId);
    const result = domain.applyLateFee(invoice.id, current?.id ?? '', referenceDate);
    if (!result.ok) toast.error(result.error); else toast.success('Late fee applied as a separate adjustment');
    setConfirm(false);
  };
  return <div className="mx-auto max-w-[1600px] space-y-6"><BillingNav /><PageHeader description="Configure late-fee policies, preview calculations and apply a separate invoice adjustment." title="Late Fee Management" /><div className="grid gap-5 xl:grid-cols-[1.05fr_1fr]"><Card className="p-5"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Late Fee Configuration</h2><p className="mt-1 text-xs text-muted-foreground">One active policy is allowed per property.</p></div><Calculator className="text-primary" /></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><Select aria-label="Property" onChange={(event) => { setConfig({ ...config, propertyId: event.target.value }); const found = domain.lateFeeConfigs.find((item) => item.propertyId === event.target.value && item.active); if (found) setConfig({ ...found }); }} value={config.propertyId}>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Input aria-label="Policy name" onChange={(event) => setConfig({ ...config, name: event.target.value })} value={config.name} /><Select aria-label="Calculation type" onChange={(event) => setConfig({ ...config, type: event.target.value })} value={config.type}><option>Flat</option><option>Percentage</option></Select><Input aria-label={config.type === 'Percentage' ? 'Percentage' : 'Fixed amount'} min="0" onChange={(event) => setConfig({ ...config, value: Number(event.target.value) })} type="number" value={config.value} /><Input aria-label="Grace period days" min="0" onChange={(event) => setConfig({ ...config, gracePeriodDays: Number(event.target.value) })} type="number" value={config.gracePeriodDays} /><Select aria-label="Frequency" onChange={(event) => setConfig({ ...config, frequency: event.target.value })} value={config.frequency}><option value="One Time">Fixed / one time</option><option value="Daily">Per-day</option><option value="Per Week">Per-week</option></Select><Input aria-label="Maximum late fee" min="0" onChange={(event) => setConfig({ ...config, maxAmount: Number(event.target.value) })} type="number" value={config.maxAmount} /><Input aria-label="Rent due day" min="1" max="28" onChange={(event) => setConfig({ ...config, dueDay: Number(event.target.value) })} type="number" value={config.dueDay} /><label className="flex items-center gap-2 text-sm sm:col-span-2"><input checked={config.active} onChange={(event) => setConfig({ ...config, active: event.target.checked })} type="checkbox" />Enable this late fee policy</label></div><Button className="mt-5" onClick={save}><Save />Save Configuration</Button></Card><Card className="p-5"><h2 className="font-semibold">Late Fee Preview</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><Select aria-label="Outstanding invoice" onChange={(event) => { setInvoiceId(event.target.value); const found = eligibleInvoices.find((item) => item.id === event.target.value); if (found) { const policy = domain.getLateFeeConfigForProperty(found.propertyId); if (policy) setConfig(policy); } }} value={invoice?.id ?? ''}>{eligibleInvoices.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.residentName}</option>)}</Select><Input aria-label="Calculation date" max={today} onChange={(event) => setReferenceDate(event.target.value)} type="date" value={referenceDate} /></div>{invoice ? <dl className="mt-5 grid gap-3 rounded-xl bg-muted/40 p-4 text-sm sm:grid-cols-2">{[['Due date', invoice.dueDate], ['Outstanding balance', formatCurrency(invoice.balance)], ['Grace period', `${config.gracePeriodDays} days`], ['Calculated fee', formatCurrency(amount)], ['Existing fee', existing ? 'Already applied' : 'None'], ['Policy', `${config.type} · ${config.frequency}`]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl> : <p className="mt-5 text-sm text-muted-foreground">No eligible invoice.</p>}<Button className="mt-5" disabled={!invoice || amount <= 0 || existing} onClick={() => setConfirm(true)}><Plus />Apply Late Fee</Button><p className="mt-3 text-xs text-muted-foreground">Finalized invoices are not silently modified. The fee is recorded as a separate Late Fee line item with its policy breakdown preserved.</p></Card></div><Card className="p-5"><h2 className="font-semibold">Property Policies</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{domain.lateFeeConfigs.map((item) => <div className="rounded-xl border border-border p-4" key={item.id}><div className="flex items-center justify-between"><p className="font-medium">{domain.propertyMap[item.propertyId]?.name}</p><StatusBadge status={item.active ? 'Active' : 'Inactive'} /></div><p className="mt-2 text-sm">{item.type === 'Percentage' ? `${item.value}%` : formatCurrency(item.value)} · {item.frequency}</p><p className="text-xs text-muted-foreground">{item.gracePeriodDays}-day grace · max {formatCurrency(item.maxAmount)}</p></div>)}</div></Card><ConfirmDialog confirmLabel="Apply Late Fee" description={`Apply ${formatCurrency(amount)} to ${invoice?.invoiceNumber}? Duplicate late fees are prevented for this invoice.`} onConfirm={apply} onOpenChange={setConfirm} open={confirm} title="Apply calculated late fee?" /></div>;
}
