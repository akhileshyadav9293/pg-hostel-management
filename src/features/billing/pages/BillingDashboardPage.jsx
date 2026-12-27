import { Download, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';

import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BillingCharts } from '../components/BillingCharts';
import { BillingNav } from '../components/BillingNav';
import { BillingStats } from '../components/BillingStats';
import { InvoiceTable } from '../components/InvoiceTable';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { useBillingStore } from '../store/billingStore';
import { exportInvoicesCsv } from '../utils/billingExport';

export function BillingDashboardPage() {
  const domain = useBillingDomain();
  const refresh = useBillingStore((state) => state.refresh);
  const [filters, setFilters] = useState({ month: '', year: '2026', propertyId: 'all', status: 'all' });
  useEffect(() => { refresh(); }, [refresh]);
  const invoices = useMemo(() => domain.invoices.filter((invoice) =>
    (!filters.month || invoice.periodStart.slice(5, 7) === filters.month)
    && (!filters.year || invoice.periodStart.startsWith(filters.year))
    && (filters.propertyId === 'all' || invoice.propertyId === filters.propertyId)
    && (filters.status === 'all' || invoice.status === filters.status)
  ), [domain.invoices, filters]);
  const billable = invoices.filter((invoice) => !['Draft', 'Cancelled', 'Voided'].includes(invoice.status));
  const summary = {
    invoiceCount: billable.length,
    totalInvoiced: billable.reduce((sum, invoice) => sum + invoice.totalAmount, 0),
    totalPaid: billable.reduce((sum, invoice) => sum + invoice.paidAmount, 0),
    outstandingBalance: billable.reduce((sum, invoice) => sum + invoice.balance, 0),
    overdueAmount: billable.filter((invoice) => invoice.status === 'Overdue').reduce((sum, invoice) => sum + invoice.balance, 0),
    paidCount: billable.filter((invoice) => invoice.status === 'Paid').length,
    overdueCount: billable.filter((invoice) => invoice.status === 'Overdue').length,
  };
  const outstanding = useBillingStore((state) => state.getOutstandingDues)();
  const overdueResidents = outstanding.filter((row) => row.overdueDays > 0 && (filters.propertyId === 'all' || row.propertyId === filters.propertyId));
  const upcoming = billable.filter((invoice) => invoice.balance > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6);
  const rentGenerated = billable.filter((invoice) => invoice.lineItems.some((item) => ['Monthly Rent', 'Prorated Rent'].includes(item.type))).reduce((sum, invoice) => sum + invoice.subtotal, 0);
  const extras = billable.reduce((sum, invoice) => sum + invoice.lineItems.filter((item) => ['Additional Charge', 'Recurring Charge'].includes(item.type)).reduce((total, item) => total + item.amount, 0), 0);
  const fees = billable.reduce((sum, invoice) => sum + invoice.lineItems.filter((item) => item.type === 'Late Fee').reduce((total, item) => total + item.amount, 0), 0);
  return <div className="mx-auto max-w-[1600px] space-y-6">
    <BillingNav />
    <PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => exportInvoicesCsv(invoices)} variant="secondary"><Download />Export</Button><Button asChild><Link to="/billing/invoices/add"><Plus />New Invoice</Link></Button></div>} description="Rent, invoices, collections and outstanding dues across your portfolio." title="Rent & Billing" />
    <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Select aria-label="Billing month" onChange={(event) => setFilters({ ...filters, month: event.target.value })} value={filters.month}><option value="">All months</option>{Array.from({ length: 12 }, (_, index) => <option key={index} value={String(index + 1).padStart(2, '0')}>{new Date(2026, index, 1).toLocaleString('en-IN', { month: 'long' })}</option>)}</Select>
      <Select aria-label="Billing year" onChange={(event) => setFilters({ ...filters, year: event.target.value })} value={filters.year}>{['2025', '2026', '2027'].map((year) => <option key={year}>{year}</option>)}</Select>
      <Select aria-label="Property" onChange={(event) => setFilters({ ...filters, propertyId: event.target.value })} value={filters.propertyId}><option value="all">All properties</option>{domain.properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}</Select>
      <Select aria-label="Invoice status" onChange={(event) => setFilters({ ...filters, status: event.target.value })} value={filters.status}><option value="all">All statuses</option>{['Draft', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}</Select>
    </Card>
    <BillingStats invoices={invoices} outstandingResidents={outstanding} summary={summary} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">{[['Rent Generated', rentGenerated], ['Additional Charges', extras], ['Late Fees', fees], ['Average Rent', outstanding.length ? summary.totalInvoiced / outstanding.length : 0], ['Collection %', `${summary.totalInvoiced ? ((summary.totalPaid / summary.totalInvoiced) * 100).toFixed(1) : 0}%`], ['Residents Owing', outstanding.length]].map(([label, value]) => <Card className="p-4" key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl font-semibold">{typeof value === 'number' ? formatCurrency(value) : value}</p></Card>)}</div>
    <BillingCharts invoices={invoices} properties={domain.properties} />
    <div className="grid gap-5 xl:grid-cols-2">
      <Widget title="Quick Actions"><div className="grid gap-2 sm:grid-cols-2">{[['Create Invoice', '/billing/invoices/add'], ['Generate Monthly Rent', '/billing/rent/generate'], ['Add Charge', '/billing/additional-charges'], ['Review Outstanding', '/billing/outstanding']].map(([label, to]) => <Button asChild key={label} variant="secondary"><Link to={to}>{label}</Link></Button>)}</div></Widget>
      <Widget title="Upcoming Due Dates">{upcoming.length ? upcoming.map((invoice) => <ListItem key={invoice.id} primary={<Link className="hover:text-primary" to={`/billing/invoices/${invoice.id}`}>{invoice.residentName}</Link>} secondary={`${invoice.invoiceNumber} · ${formatDate(invoice.dueDate)}`} value={formatCurrency(invoice.balance)} />) : <EmptyState compact description="No upcoming balances match these filters." title="No dues" />}</Widget>
      <Widget title="Overdue Residents">{overdueResidents.slice(0, 6).map((row) => <ListItem key={row.residentId} primary={row.residentName} secondary={`${row.propertyName} · ${row.overdueDays} days overdue`} value={formatCurrency(row.outstanding)} />)}{!overdueResidents.length ? <p className="py-3 text-sm text-muted-foreground">No overdue residents.</p> : null}</Widget>
      <Widget title="Recent Billing Activities">{domain.activities.slice(0, 7).map((activity) => <ListItem key={activity.id} primary={activity.title} secondary={activity.description} value={formatDate(activity.at.slice(0, 10))} />)}</Widget>
      <Widget title="Property-wise Billing">{domain.properties.map((property) => { const rows = billable.filter((item) => item.propertyId === property.id); return <ListItem key={property.id} primary={property.name} secondary={`${rows.length} invoices`} value={formatCurrency(rows.reduce((sum, item) => sum + item.balance, 0))} />; })}</Widget>
    </div>
    <Card className="p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Recent Invoices</h2><Button asChild size="sm" variant="ghost"><Link to="/billing/invoices">View all</Link></Button></div><InvoiceTable compact invoices={[...invoices].sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate)).slice(0, 6)} /></Card>
  </div>;
}

function Widget({ title, children }) {
  return <Card className="p-5"><h2 className="mb-4 font-semibold">{title}</h2><div className="divide-y divide-border">{children}</div></Card>;
}

function ListItem({ primary, secondary, value }) {
  return <div className="flex items-center justify-between gap-3 py-3 first:pt-0"><div className="min-w-0"><p className="truncate text-sm font-medium">{primary}</p><p className="truncate text-xs text-muted-foreground">{secondary}</p></div><span className="shrink-0 text-sm font-medium">{value}</span></div>;
}
