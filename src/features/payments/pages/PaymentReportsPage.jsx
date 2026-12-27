import { Download, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { PaymentsNav } from '../components/PaymentsNav';
import { usePaymentDomain } from '../hooks/usePaymentDomain';
import { exportCsv } from '../utils/paymentExport';

const reports = ['Daily Collection', 'Weekly Collection', 'Monthly Collection', 'Yearly Collection', 'Property-wise Collection', 'Resident-wise Payment History', 'Payment Method Report', 'Category-wise Collection', 'Pending Payments', 'Partially Paid Invoices', 'Refund Report', 'Security Deposit Report', 'Deposit Deduction Report', 'Deposit Settlement Report'];

export function PaymentReportsPage() {
  const domain = usePaymentDomain();
  const [report, setReport] = useState('Monthly Collection');
  const [propertyId, setPropertyId] = useState('all');
  const [residentId, setResidentId] = useState('all');
  const [category, setCategory] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const payments = useMemo(() => domain.payments.filter((item) => item.status === 'Completed' && item.category !== 'Security Deposit' && (propertyId === 'all' || item.propertyId === propertyId) && (residentId === 'all' || item.residentId === residentId) && (category === 'all' || item.category === category) && (!from || item.paymentDate >= from) && (!to || item.paymentDate <= to)), [domain.payments, propertyId, residentId, category, from, to]);
  const filteredRefunds = domain.refunds.filter((item) => item.status === 'Completed' && (propertyId === 'all' || item.propertyId === propertyId));
  const filteredDeposits = domain.securityDeposits.filter((item) => propertyId === 'all' || item.propertyId === propertyId);
  const filteredDeductions = domain.depositDeductions.filter((item) => (propertyId === 'all' || item.propertyId === propertyId) && (report !== 'Deposit Deduction Report' || item.status === 'Approved'));
  const summary = useMemo(() => {
    if (report === 'Refund Report') return filteredRefunds.reduce((sum, item) => sum + item.amount, 0);
    if (report === 'Security Deposit Report') return domain.depositCollections.filter((item) => item.status === 'Collected' && filteredDeposits.some((deposit) => deposit.id === item.depositId)).reduce((sum, item) => sum + item.amount, 0);
    if (report === 'Deposit Deduction Report') return filteredDeductions.filter((item) => item.status === 'Approved').reduce((sum, item) => sum + item.amount, 0);
    if (report === 'Deposit Settlement Report') return filteredDeposits.reduce((sum, item) => sum + domain.calculateRefundableAmount(item.id), 0);
    if (report === 'Pending Payments') return domain.invoices.filter((item) => item.balance > 0 && !['Draft', 'Cancelled', 'Voided'].includes(item.status) && (propertyId === 'all' || item.propertyId === propertyId)).reduce((sum, item) => sum + item.balance, 0);
    if (report === 'Partially Paid Invoices') return domain.invoices.filter((item) => item.status === 'Partially Paid' && (propertyId === 'all' || item.propertyId === propertyId)).reduce((sum, item) => sum + item.balance, 0);
    return payments.reduce((sum, item) => sum + item.amount, 0);
  }, [report, filteredRefunds, filteredDeposits, filteredDeductions, domain, propertyId, payments]);
  const grouped = groupRows(report, payments);
  const columns = [
    { key: 'label', header: report === 'Resident-wise Payment History' ? 'Resident' : 'Report Item' },
    { key: 'count', header: 'Records' },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'status', header: 'Classification', render: (_, row) => <StatusBadge status={row.status} /> },
  ];
  const invoiceRows = domain.invoices.filter((item) => (
    item.balance > 0
    && !['Draft', 'Cancelled', 'Voided'].includes(item.status)
    && (propertyId === 'all' || item.propertyId === propertyId)
    && (residentId === 'all' || item.residentId === residentId)
    && (report !== 'Partially Paid Invoices' || item.status === 'Partially Paid')
  ));
  const detailedRows = report === 'Refund Report' ? filteredRefunds.map((item) => ({ id: item.id, label: `${item.residentName} · ${item.id}`, count: 1, amount: item.amount, status: item.status })) : report === 'Security Deposit Report' ? filteredDeposits.map((item) => ({ id: item.id, label: `${item.residentName} · ${item.id}`, count: 1, amount: domain.depositCollections.filter((collection) => collection.depositId === item.id && collection.status === 'Collected').reduce((sum, collection) => sum + collection.amount, 0), status: 'Deposit Liability' })) : report === 'Deposit Deduction Report' ? filteredDeductions.map((item) => ({ id: item.id, label: `${item.category} · ${item.depositId}`, count: 1, amount: item.amount, status: item.status })) : report === 'Deposit Settlement Report' ? filteredDeposits.map((item) => ({ id: item.id, label: `${item.residentName} · ${item.id}`, count: 1, amount: domain.calculateRefundableAmount(item.id), status: 'Refundable' })) : ['Pending Payments', 'Partially Paid Invoices'].includes(report) ? invoiceRows.map((item) => ({ id: item.id, label: `${item.residentName} · ${item.invoiceNumber}`, count: 1, amount: item.balance, status: item.status })) : grouped;
  const exportReport = () => {
    exportCsv(`${report.toLowerCase().replaceAll(' ', '-')}.csv`, ['Report Item', 'Records', 'Amount', 'Status'], detailedRows.map((row) => [row.label, row.count, row.amount, row.status]));
    toast.success('Report exported');
  };
  return <div className="mx-auto max-w-[1600px] space-y-6"><PaymentsNav /><PageHeader actions={<div className="flex gap-2"><Button onClick={() => window.print()} variant="secondary"><Printer />Print</Button><Button onClick={exportReport} variant="secondary"><Download />Export CSV</Button></div>} description="Revenue, deposits, refunds, outstanding balances and settlement reports." title="Payment Reports" /><Card className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6"><Select aria-label="Report type" onChange={(event) => setReport(event.target.value)} value={report}>{reports.map((item) => <option key={item}>{item}</option>)}</Select><Select aria-label="Property" onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Select aria-label="Resident" onChange={(event) => setResidentId(event.target.value)} value={residentId}><option value="all">All residents</option>{domain.residents.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}</Select><Select aria-label="Category" onChange={(event) => setCategory(event.target.value)} value={category}><option value="all">All categories</option>{domain.settings.paymentCategories.map((item) => <option key={item}>{item}</option>)}</Select><input aria-label="From date" className="h-10 rounded-lg border border-input bg-transparent px-3 text-sm" onChange={(event) => setFrom(event.target.value)} type="date" value={from} /><input aria-label="To date" className="h-10 rounded-lg border border-input bg-transparent px-3 text-sm" onChange={(event) => setTo(event.target.value)} type="date" value={to} /></Card><div className="grid gap-4 sm:grid-cols-3"><Card className="p-5"><p className="text-xs text-muted-foreground">Report Total</p><p className="mt-2 text-3xl font-semibold">{formatCurrency(summary)}</p></Card><Card className="p-5"><p className="text-xs text-muted-foreground">Detailed Rows</p><p className="mt-2 text-3xl font-semibold">{detailedRows.length}</p></Card><Card className="p-5"><p className="text-xs text-muted-foreground">Accounting Treatment</p><p className="mt-2 font-semibold">{['Security Deposit Report', 'Deposit Deduction Report', 'Deposit Settlement Report'].includes(report) ? 'Refundable liability' : report === 'Refund Report' ? 'Liability settlement' : 'Revenue / collection'}</p></Card></div><DataTable caption={report} columns={columns} data={detailedRows} emptyState={{ title: 'No report data', description: 'Adjust filters or select another report.' }} getRowId={(row) => row.id ?? row.label} /></div>;
}

function groupRows(report, payments) {
  const key = report === 'Property-wise Collection' ? 'propertyId'
    : report === 'Resident-wise Payment History' ? 'residentName'
      : report === 'Payment Method Report' ? 'paymentMethod'
        : report === 'Category-wise Collection' ? 'category'
          : report.startsWith('Yearly') ? 'year'
            : report.startsWith('Daily') ? 'paymentDate'
              : report.startsWith('Weekly') ? 'week'
                : 'month';
  const groups = payments.reduce((result, payment) => {
    const label = key === 'year' ? payment.paymentDate.slice(0, 4)
      : key === 'week' ? weekStart(payment.paymentDate)
      : key === 'month' ? payment.paymentDate.slice(0, 7)
        : payment[key];
    result[label] ??= { id: label, label, count: 0, amount: 0, status: 'Revenue Collection' };
    result[label].count += 1;
    result[label].amount += payment.amount;
    return result;
  }, {});
  return Object.values(groups).sort((a, b) => b.label.localeCompare(a.label));
}

function weekStart(date) {
  const value = new Date(`${date}T00:00:00Z`);
  const day = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() - day + 1);
  return value.toISOString().slice(0, 10);
}
