import { CalendarPlus, Download, WandSparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { exportRowsCsv } from '../utils/billingExport';

export function RentManagementPage() {
  const domain = useBillingDomain();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [period, setPeriod] = useState(currentMonth);
  const preview = domain.previewMonthlyRent({ period, prorationMethod: domain.settings.prorationMethod });
  const rows = (preview.data ?? []).map((row) => ({ ...row, eligible: !row.duplicate, reason: row.duplicate ? 'Already billed' : 'Eligible', rentAmount: row.amount, checkInDate: row.stayStart, expectedCheckOutDate: row.checkoutDate, billingStart: row.periodStart, billingEnd: row.periodEnd, prorationLabel: row.prorationBasis }));
  const eligible = rows.filter((row) => row.eligible);
  const total = eligible.reduce((sum, row) => sum + Number(row.rentAmount || 0), 0);
  const billed = rows.filter((row) => row.duplicate);
  const exportRows = () => {
    exportRowsCsv('monthly-rent.csv', ['Resident', 'Property', 'Room', 'Bed', 'Rent', 'Eligibility'], rows.map((row) => [row.residentName, row.propertyId, row.roomId, row.bedId, row.rentAmount, row.reason]));
    toast.success('Rent report exported');
  };
  return <div className="mx-auto max-w-[1600px] space-y-6">
    <BillingNav />
    <PageHeader actions={<div className="flex gap-2"><Button onClick={exportRows} variant="secondary"><Download />Export</Button><Button asChild><Link to="/billing/rent/generate"><WandSparkles />Generate Rent</Link></Button></div>} description="Track monthly rent coverage and generate invoices from active allocations." title="Monthly Rent" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">{[['Active Residents', rows.filter((row) => row.eligible || row.duplicate).length], ['Rent Eligible', eligible.length], ['Already Billed', billed.length], ['Total Monthly Rent', formatCurrency(total)], ['Pending Rent', formatCurrency(rows.filter((row) => row.eligible).reduce((sum, row) => sum + row.rentAmount, 0))], ['Excluded / Skipped', rows.filter((row) => !row.eligible && !row.duplicate).length]].map(([label, value]) => <Card className="p-5" key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Card>)}</div>
    <Card className="flex flex-wrap items-center justify-between gap-3 p-4"><div><h2 className="font-semibold">Rent Coverage</h2><p className="text-xs text-muted-foreground">Eligibility uses active allocation, check-in and finalized checkout records.</p></div><input aria-label="Billing period" className="h-10 rounded-lg border border-input bg-transparent px-3 text-sm" onChange={(event) => setPeriod(event.target.value)} type="month" value={period} /></Card>
    <Card className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm"><thead className="bg-muted/60 text-muted-foreground"><tr>{['Resident', 'Property', 'Room / Bed', 'Check-in', 'Expected Checkout', 'Monthly Rent', 'Billing Dates', 'Eligibility'].map((title) => <th className="px-5 py-3 text-left font-medium" key={title}>{title}</th>)}</tr></thead><tbody className="divide-y divide-border">{rows.map((row) => <tr key={row.residentId}><td className="px-5 py-4 font-medium">{row.residentName}<p className="text-xs text-muted-foreground">{row.residentCode}</p></td><td className="px-5 py-4">{domain.propertyMap[row.propertyId]?.name}</td><td className="px-5 py-4">{row.roomNumber ?? '—'} / {row.bedNumber ?? '—'}</td><td className="px-5 py-4">{formatDate(row.checkInDate)}</td><td className="px-5 py-4">{row.expectedCheckOutDate ? formatDate(row.expectedCheckOutDate) : '—'}</td><td className="px-5 py-4">{formatCurrency(row.monthlyRent)}</td><td className="px-5 py-4">{row.billingStart ? `${formatDate(row.billingStart)} – ${formatDate(row.billingEnd)}` : '—'}</td><td className="px-5 py-4"><span className={row.eligible ? 'text-emerald-600' : 'text-muted-foreground'}>{row.eligible ? 'Eligible' : row.reason}</span></td></tr>)}</tbody></table>{!rows.length ? <p className="p-6 text-sm text-muted-foreground">No allocations found for this period.</p> : null}</Card>
  </div>;
}
