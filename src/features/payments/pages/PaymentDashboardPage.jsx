import { Download, FileBarChart, Plus, Receipt, RefreshCcw, ShieldPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { PaymentCharts } from '../components/PaymentCharts';
import { PaymentStats } from '../components/PaymentStats';
import { PaymentTable } from '../components/PaymentTable';
import { PaymentsNav } from '../components/PaymentsNav';
import { usePaymentDomain } from '../hooks/usePaymentDomain';
import { exportCsv } from '../utils/paymentExport';

export function PaymentDashboardPage() {
  const domain = usePaymentDomain();
  const [period, setPeriod] = useState('month');
  const [propertyId, setPropertyId] = useState('all');
  const summary = useMemo(() => domain.getDashboardSummary({ period, propertyId: propertyId === 'all' ? undefined : propertyId }), [domain, period, propertyId]);
  const payments = domain.payments.filter((item) => propertyId === 'all' || item.propertyId === propertyId);
  const refunds = domain.refunds.filter((item) => propertyId === 'all' || item.propertyId === propertyId);
  const deposits = domain.securityDeposits.filter((item) => propertyId === 'all' || item.propertyId === propertyId);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const today = new Date().toISOString().slice(0, 10);
  const todayRows = payments.filter((item) => item.paymentDate === today && item.status === 'Completed');
  const pending = domain.invoices.filter((item) => item.balance > 0 && !['Draft', 'Cancelled', 'Voided', 'Paid'].includes(item.status));
  return <div className="mx-auto max-w-[1600px] space-y-6"><PaymentsNav /><PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => exportCsv('payment-collections.csv', ['Payment', 'Resident', 'Property', 'Category', 'Date', 'Method', 'Amount', 'Status'], payments.map((item) => [item.id, item.residentName, item.propertyId, item.category, item.paymentDate, item.paymentMethod, item.amount, item.status]))} variant="secondary"><Download />Export</Button><Button asChild><Link to="/payments/add"><Plus />Record Payment</Link></Button></div>} description="Collections, receipts, refundable deposits, refunds and financial reporting." title="Payment Dashboard" /><Card className="grid gap-3 p-4 sm:grid-cols-2"><Select aria-label="Date range" onChange={(event) => setPeriod(event.target.value)} value={period}><option value="today">Today</option><option value="week">Last 7 days</option><option value="month">This month</option><option value="year">This year</option><option value="all">All time</option></Select><Select aria-label="Property" onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></Card><PaymentStats summary={summary} /><PaymentCharts payments={payments} properties={domain.properties} refunds={refunds} /><div className="grid gap-5 xl:grid-cols-2"><Widget title="Recent Transactions"><PaymentTable compact domain={domain} payments={[...payments].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)).slice(0, 6)} /></Widget><Widget title="Latest Security Deposits">{deposits.slice(0, 6).map((deposit) => <ListItem action={<Link className="text-primary" to={`/payments/security-deposits/${deposit.id}`}>View</Link>} key={deposit.id} primary={deposit.residentName} secondary={`${deposit.id} · ${domain.propertyMap[deposit.propertyId]?.name}`} value={formatCurrency(domain.calculateDepositBalance(deposit.id))} />)}</Widget><Widget title="Recent Refunds">{refunds.slice(0, 6).map((refund) => <ListItem key={refund.id} primary={refund.residentName} secondary={`${refund.id} · ${refund.status}`} value={formatCurrency(refund.amount)} />)}</Widget><Widget title="Pending Payment Follow-ups">{pending.filter((invoice) => propertyId === 'all' || invoice.propertyId === propertyId).slice(0, 6).map((invoice) => <ListItem key={invoice.id} primary={invoice.residentName} secondary={`${invoice.invoiceNumber} · Due ${formatDate(invoice.dueDate)}`} value={formatCurrency(invoice.balance)} />)}</Widget><Widget title="Today's Collection Summary"><ListItem primary={`${todayRows.length} completed transactions`} secondary={`Collections for ${formatDate(today)}`} value={formatCurrency(todayRows.filter((item) => item.category !== 'Security Deposit').reduce((sum, item) => sum + item.amount, 0))} /><p className="mt-3 text-xs text-muted-foreground">Security deposits are shown separately as refundable liabilities.</p></Widget><Widget title="Quick Actions"><div className="grid gap-2 sm:grid-cols-2">{[[Plus, 'Record Payment', '/payments/add'], [ShieldPlus, 'Collect Deposit', '/payments/security-deposits/add'], [RefreshCcw, 'Process Refund', '/payments/refunds/add'], [Receipt, 'Transactions', '/payments/transactions'], [FileBarChart, 'View Reports', '/payments/reports']].map(([Icon, label, to]) => <Button asChild key={label} variant="secondary"><Link to={to}><Icon />{label}</Link></Button>)}</div></Widget></div><Widget title={`Current Month · ${currentMonth}`}><p className="text-sm text-muted-foreground">Revenue collection excludes deposits, cancelled transactions and refunds. Security deposits remain refundable liabilities until settled.</p></Widget></div>;
}

function Widget({ title, children }) {
  return <Card className="overflow-hidden p-5"><h2 className="mb-4 font-semibold">{title}</h2><div className="divide-y divide-border">{children}</div></Card>;
}

function ListItem({ primary, secondary, value, action }) {
  return <div className="flex items-center justify-between gap-3 py-3 first:pt-0"><div className="min-w-0"><p className="truncate text-sm font-medium">{primary}</p><p className="truncate text-xs text-muted-foreground">{secondary}</p></div><div className="flex shrink-0 items-center gap-2"><span className="text-sm font-medium">{value}</span>{action}</div></div>;
}
