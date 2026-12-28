import { Download, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { ContactActions } from '@/components/common/ContactActions';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { exportOutstandingCsv } from '../utils/billingExport';

export function OutstandingDuesPage() {
  const domain = useBillingDomain();
  const [search, setSearch] = useState('');
  const [propertyId, setPropertyId] = useState('all');
  const [overdue, setOverdue] = useState('all');
  const [sort, setSort] = useState('outstanding');
  const [period, setPeriod] = useState('');
  const rows = useMemo(() => domain.getOutstandingDues({ propertyId: propertyId === 'all' ? undefined : propertyId }).filter((row) => (!period || row.invoices.some((invoice) => invoice.periodStart.startsWith(period))) && (!search || [row.residentName, row.residentCode, row.mobile].some((value) => String(value).toLowerCase().includes(search.toLowerCase()))) && (overdue === 'all' || (overdue === 'overdue' ? row.overdueDays > 0 : row.overdueDays === 0))).sort((a, b) => sort === 'outstanding' ? b.outstanding - a.outstanding : String(a.oldestDueDate).localeCompare(String(b.oldestDueDate))), [domain, search, propertyId, overdue, sort, period]);
  const total = rows.reduce((sum, row) => sum + row.outstanding, 0);
  const columns = [
    { key: 'residentName', header: 'Resident', render: (value, row) => <div><Link className="font-medium hover:text-primary" to={`/residents/${row.residentId}`}>{value}</Link><p className="text-xs text-muted-foreground">{row.residentCode} · {row.mobile}</p></div> },
    { key: 'propertyName', header: 'Property / Room', render: (value, row) => <div><p>{value}</p><p className="text-xs text-muted-foreground">{row.roomNumber ?? 'Room —'} / {row.bedNumber ?? 'Bed —'}</p></div> },
    { key: 'totalBilled', header: 'Total Billed', render: (value) => formatCurrency(value) },
    { key: 'totalPaid', header: 'Paid', render: (value) => formatCurrency(value) },
    { key: 'outstanding', header: 'Outstanding', render: (value) => <span className="font-medium text-destructive">{formatCurrency(value)}</span> },
    { key: 'oldestDueDate', header: 'Oldest Due', render: (value, row) => <div><p>{formatDate(value)}</p><StatusBadge className="mt-1" status={row.overdueDays ? `${row.overdueDays}d Overdue` : 'Due'} /></div> },
    { key: 'invoiceCount', header: 'Pending Invoices' },
    { key: 'actions', header: 'Actions', render: (_, row) => <div className="flex items-center gap-1"><ContactActions compact message={`Hello ${row.residentName}, this is a reminder from HPM regarding your outstanding balance of ${formatCurrency(row.outstanding)}.`} name={row.residentName} phone={row.mobile} /><Button asChild size="sm" variant="ghost"><Link to={`/billing/invoices?resident=${row.residentId}`}>View Billing</Link></Button></div> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><BillingNav /><PageHeader actions={<div className="flex gap-2"><Button onClick={() => window.print()} variant="secondary"><Printer />Print</Button><Button onClick={() => { exportOutstandingCsv(rows); toast.success('Outstanding report exported'); }} variant="secondary"><Download />Export CSV</Button></div>} description="Dues are calculated from finalized invoice balances and valid read-only payment allocations." title="Outstanding Dues" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Residents with Dues', rows.length], ['Total Outstanding', formatCurrency(total)], ['Overdue Residents', rows.filter((row) => row.overdueDays > 0).length], ['Pending Invoices', rows.reduce((sum, row) => sum + row.invoiceCount, 0)]].map(([label, value]) => <Card className="p-5" key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Card>)}</div><Card className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5"><SearchInput onChange={(event) => setSearch(event.target.value)} placeholder="Resident, ID or mobile" value={search} /><Select aria-label="Property filter" onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><input aria-label="Billing period" className="h-10 rounded-lg border border-input bg-transparent px-3 text-sm" onChange={(event) => setPeriod(event.target.value)} type="month" value={period} /><Select aria-label="Overdue filter" onChange={(event) => setOverdue(event.target.value)} value={overdue}><option value="all">All pending dues</option><option value="overdue">Overdue only</option><option value="current">Not overdue</option></Select><Select aria-label="Sort outstanding" onChange={(event) => setSort(event.target.value)} value={sort}><option value="outstanding">Highest outstanding</option><option value="due">Oldest due date</option></Select></Card><DataTable caption="Outstanding dues" columns={columns} data={rows} emptyState={{ title: 'No outstanding dues', description: 'Every resident is currently settled.' }} getRowId={(row) => row.residentId} /></div>;
}
