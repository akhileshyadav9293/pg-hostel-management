import { Download, Plus, Power, WandSparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { exportRowsCsv } from '../utils/billingExport';

export function RecurringChargesPage() {
  const domain = useBillingDomain();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [search, setSearch] = useState('');
  const [propertyId, setPropertyId] = useState('all');
  const [form, setForm] = useState({});
  const openForm = (rule = null) => {
    setEditing(rule);
    setForm(rule ? { ...rule } : { name: '', chargeCode: '', propertyId: domain.properties[0]?.id ?? '', residentId: domain.residents[0]?.id ?? '', amount: 0, frequency: 'Monthly', startDate: new Date().toISOString().slice(0, 10), endDate: '', active: true, dayOfMonth: 1, taxable: false, description: '' });
    setOpen(true);
  };
  const resident = domain.residents.find((item) => item.id === form.residentId);
  const rows = domain.recurringRules.filter((rule) => (propertyId === 'all' || rule.propertyId === propertyId) && (!search || [rule.name, rule.chargeCode, rule.residentName].some((value) => String(value).toLowerCase().includes(search.toLowerCase()))));
  const previewResult = useMemo(() => domain.generateRecurringChargePreview(period), [domain, period]);
  const preview = previewResult.data ?? [];
  const save = (event) => {
    event.preventDefault();
    const allocation = domain.roomDomain.allocations.find((item) => item.residentId === resident?.id);
    const result = editing ? domain.updateRecurringRule(editing.id, form) : domain.addRecurringRule({ ...form, residentName: resident?.fullName ?? '', propertyId: allocation?.propertyId ?? form.propertyId, buildingId: allocation?.buildingId ?? '', floorId: allocation?.floorId ?? '', roomId: allocation?.roomId ?? '', bedId: allocation?.bedId ?? '', allocationId: allocation?.id ?? '', notes: '' });
    if (!result.ok) return toast.error(result.error);
    toast.success(editing ? 'Recurring rule updated' : 'Recurring rule created');
    setOpen(false);
  };
  const columns = [
    { key: 'name', header: 'Rule', render: (value, row) => <div><p className="font-medium">{value}</p><p className="text-xs text-muted-foreground">{row.chargeCode}</p></div> },
    { key: 'residentName', header: 'Applicable Resident' },
    { key: 'propertyId', header: 'Property', render: (value) => domain.propertyMap[value]?.name },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'frequency', header: 'Frequency' },
    { key: 'startDate', header: 'Start', render: (value) => formatDate(value) },
    { key: 'active', header: 'Status', render: (value) => <StatusBadge status={value ? 'Active' : 'Inactive'} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <div className="flex gap-1"><Button aria-label="Edit recurring rule" onClick={() => openForm(row)} size="sm" variant="ghost">Edit</Button><Button aria-label="Toggle recurring rule" onClick={() => { const result = domain.setRecurringRuleActive(row.id, !row.active); if (!result.ok) toast.error(result.error); else toast.success(`Rule ${row.active ? 'deactivated' : 'activated'}`); }} size="icon" variant="ghost"><Power /></Button></div> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><BillingNav /><PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => { exportRowsCsv('recurring-charges.csv', ['Rule', 'Resident', 'Property', 'Amount', 'Frequency', 'Status'], rows.map((row) => [row.name, row.residentName, row.propertyId, row.amount, row.frequency, row.active ? 'Active' : 'Inactive'])); toast.success('Rules exported'); }} variant="secondary"><Download />Export</Button><Button onClick={() => openForm()}><Plus />Add Rule</Button></div>} description="Configure recurring charges and manually preview or generate them for a billing period." title="Recurring Charges" /><Card className="flex flex-wrap items-end justify-between gap-3 p-4"><div className="flex flex-wrap gap-3"><input aria-label="Search rules" className="h-10 rounded-lg border border-input bg-transparent px-3 text-sm" onChange={(event) => setSearch(event.target.value)} placeholder="Search rules" value={search} /><Select aria-label="Property filter" onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></div><div className="flex flex-wrap items-end gap-2"><label className="space-y-1 text-xs text-muted-foreground">Preview month<input className="block h-10 rounded-lg border border-input bg-transparent px-3 text-sm text-foreground" onChange={(event) => setPeriod(event.target.value)} type="month" value={period} /></label><Button onClick={() => { const result = domain.applyRecurringCharges(period); if (!result.ok) toast.error(result.error); else toast.success(`${result.data.created.length} recurring charge(s) generated`); }} variant="secondary"><WandSparkles />Generate Preview Charges</Button></div></Card><DataTable caption="Recurring charge rules" columns={columns} data={rows} emptyState={{ title: 'No recurring rules', description: 'Create a rule for periodic resident charges.' }} getRowId={(row) => row.id} /><Card className="p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Manual Generation Preview · {period}</h2><span className="text-sm text-muted-foreground">{preview.length} eligible rule(s)</span></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{preview.map((row) => <div className="rounded-xl bg-muted/40 p-4" key={row.recurringRuleId}><p className="font-medium">{row.name}</p><p className="text-xs text-muted-foreground">{row.residentName}</p><p className="mt-2 font-semibold">{formatCurrency(row.amount)}</p></div>)}</div></Card><Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setEditing(null); }}><DialogContent><DialogTitle>{editing ? 'Edit Recurring Charge' : 'Add Recurring Charge'}</DialogTitle><DialogDescription className="mt-1">Rules generate separate pending charges during manual processing; no background scheduler runs in this frontend.</DialogDescription><form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={save}><Input aria-label="Charge name" onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Charge name" required value={form.name ?? ''} /><Input aria-label="Charge code" onChange={(event) => setForm({ ...form, chargeCode: event.target.value })} placeholder="Charge code" required value={form.chargeCode ?? ''} /><Select aria-label="Resident" onChange={(event) => setForm({ ...form, residentId: event.target.value })} value={form.residentId ?? ''}>{domain.residents.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}</Select><Input aria-label="Amount" min="0" onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} type="number" value={form.amount ?? 0} /><Select aria-label="Frequency" onChange={(event) => setForm({ ...form, frequency: event.target.value })} value={form.frequency ?? 'Monthly'}>{['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Custom'].map((item) => <option key={item}>{item}</option>)}</Select><Input aria-label="Day of month" min="1" max="28" onChange={(event) => setForm({ ...form, dayOfMonth: Number(event.target.value) })} type="number" value={form.dayOfMonth ?? 1} /><Input aria-label="Start date" onChange={(event) => setForm({ ...form, startDate: event.target.value })} type="date" value={form.startDate ?? ''} /><Input aria-label="End date" onChange={(event) => setForm({ ...form, endDate: event.target.value })} type="date" value={form.endDate ?? ''} /><label className="flex items-center gap-2 text-sm"><input checked={form.active ?? true} onChange={(event) => setForm({ ...form, active: event.target.checked })} type="checkbox" />Active and eligible for preview</label><label className="flex items-center gap-2 text-sm"><input checked={form.taxable ?? false} onChange={(event) => setForm({ ...form, taxable: event.target.checked })} type="checkbox" />Taxable</label><div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => setOpen(false)} type="button" variant="ghost">Cancel</Button><Button type="submit">Save Rule</Button></div></form></DialogContent></Dialog></div>;
}
