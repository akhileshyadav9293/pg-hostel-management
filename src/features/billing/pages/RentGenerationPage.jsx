import { Check, ChevronRight, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';

export function RentGenerationPage() {
  const domain = useBillingDomain();
  const navigate = useNavigate();
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [propertyId, setPropertyId] = useState('all');
  const [method, setMethod] = useState(domain.settings.prorationMethod === 'fixed-30' ? 'fixed-30' : 'calendar-days');
  const [step, setStep] = useState(1);
  const runPreview = () => domain.previewMonthlyRent({
    period,
    propertyId: propertyId === 'all' ? undefined : propertyId,
    prorationMethod: method,
  });
  const previewResult = runPreview();
  const previewRows = (previewResult.data ?? []).map((row) => ({
    ...row,
    eligible: !row.duplicate,
    reason: row.duplicate ? 'Already billed' : 'Eligible',
    rentAmount: row.amount,
    billingStart: row.periodStart,
    billingEnd: row.periodEnd,
    prorationLabel: row.prorationBasis,
  }));
  const [selected, setSelected] = useState(() => previewRows.filter((row) => row.eligible).map((row) => row.residentId));
  const refresh = () => {
    const next = runPreview();
    setSelected((next.data ?? []).filter((row) => !row.duplicate).map((row) => row.residentId));
    return next;
  };
  const eligible = previewRows.filter((row) => row.eligible);
  const generate = () => {
    const result = domain.generateMonthlyRent({
      period,
      propertyId: propertyId === 'all' ? undefined : propertyId,
      residentIds: selected,
      prorationMethod: method,
    });
    if (!result.ok) return toast.error(result.error);
    toast.success(`${result.data.generated.length} rent invoice${result.data.generated.length === 1 ? '' : 's'} generated`);
    navigate('/billing/invoices');
  };
  return <div className="mx-auto max-w-5xl space-y-6">
    <BillingNav />
    <PageHeader description="Review eligibility, proration and duplicate protection before generating invoices." title="Generate Monthly Rent" />
    <div className="grid grid-cols-4 gap-2">{['Period', 'Eligible', 'Preview', 'Generate'].map((label, index) => <div className={`rounded-xl p-3 text-center text-xs font-medium ${step >= index + 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`} key={label}>{index + 1}. {label}</div>)}</div>
    {step === 1 ? <Card className="space-y-5 p-6"><h2 className="font-semibold">Select billing period</h2><div className="grid gap-4 sm:grid-cols-3"><label className="space-y-2 text-sm font-medium">Month<input className="block h-10 w-full rounded-lg border border-input bg-transparent px-3" onChange={(event) => setPeriod(event.target.value)} type="month" value={period} /></label><label className="space-y-2 text-sm font-medium">Property<Select onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></label><label className="space-y-2 text-sm font-medium">Proration<Select onChange={(event) => setMethod(event.target.value)} value={method}><option value="calendar-days">Actual Calendar Days</option><option value="fixed-30">Fixed 30-Day Month</option><option value="full-month">Full Month</option></Select></label></div><Button onClick={() => { refresh(); setStep(2); }}>Fetch Residents<ChevronRight /></Button></Card> : null}
    {step === 2 ? <Card className="p-5"><h2 className="font-semibold">Eligibility Review</h2><p className="mt-1 text-sm text-muted-foreground">Only eligible residents are selected. Existing invoices and finalized checkouts are excluded.</p><div className="mt-5 divide-y divide-border">{previewRows.map((row) => <label className="flex items-center gap-3 py-3" key={row.residentId}><input checked={row.eligible && selected.includes(row.residentId)} disabled={!row.eligible} onChange={() => setSelected((items) => items.includes(row.residentId) ? items.filter((id) => id !== row.residentId) : [...items, row.residentId])} type="checkbox" /><div className="min-w-0 flex-1"><p className="font-medium">{row.residentName}</p><p className="text-xs text-muted-foreground">{domain.propertyMap[row.propertyId]?.name} · {domain.roomDomain.roomMap[row.roomId]?.number ?? 'Room —'} · {domain.roomDomain.beds.find((bed) => bed.id === row.bedId)?.number ?? 'Bed —'}</p></div><div className="text-right"><p className="font-medium">{formatCurrency(row.rentAmount)}</p><p className="text-xs text-muted-foreground">{row.eligible ? 'Eligible' : row.reason}</p></div></label>)}{!previewRows.length ? <p className="py-6 text-sm text-muted-foreground">No active residents were found.</p> : null}</div><div className="mt-5 flex justify-between"><Button onClick={() => setStep(1)} variant="ghost">Back</Button><Button disabled={!selected.length} onClick={() => setStep(3)}>Preview {selected.length} Invoice(s)<ChevronRight /></Button></div></Card> : null}
    {step === 3 ? <Card className="p-5"><h2 className="font-semibold">Invoice Preview</h2><div className="mt-4 divide-y divide-border">{eligible.filter((row) => selected.includes(row.residentId)).map((row) => <div className="flex items-center justify-between gap-3 py-4" key={row.residentId}><div><p className="font-medium">{row.residentName}</p><p className="text-xs text-muted-foreground">{row.billingStart} – {row.billingEnd} · {row.prorationLabel}</p></div><p className="font-semibold">{formatCurrency(row.rentAmount)}</p></div>)}</div><div className="mt-5 rounded-xl bg-muted/40 p-4 text-right"><p className="text-xs text-muted-foreground">Total invoices</p><p className="text-2xl font-semibold">{formatCurrency(eligible.filter((row) => selected.includes(row.residentId)).reduce((sum, row) => sum + row.rentAmount, 0))}</p></div><div className="mt-5 flex justify-between"><Button onClick={() => setStep(2)} variant="ghost">Back</Button><Button onClick={() => setStep(4)}>Continue<ChevronRight /></Button></div></Card> : null}
    {step === 4 ? <Card className="p-8 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary"><Check /></span><h2 className="mt-4 text-lg font-semibold">Ready to generate</h2><p className="mt-2 text-sm text-muted-foreground">A separate draft invoice will be created for each selected resident. Existing invoices will not be regenerated.</p><div className="mt-6 flex justify-center gap-2"><Button onClick={() => setStep(3)} variant="ghost">Back</Button><Button onClick={generate}><WandSparkles />Generate Invoices</Button></div></Card> : null}
  </div>;
}
