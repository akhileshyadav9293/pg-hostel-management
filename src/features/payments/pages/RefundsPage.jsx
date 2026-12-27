import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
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

export function RefundsPage() {
  const domain = usePaymentDomain();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const rows = domain.refunds.filter((item) => (status === 'all' || item.status === status) && (!search || [item.id, item.depositId, item.residentName].some((value) => String(value).toLowerCase().includes(search.toLowerCase()))));
  const columns = [
    { key: 'id', header: 'Refund', render: (value) => <Link className="font-medium text-primary" to={`/payments/refunds/${value}`}>{value}</Link> },
    { key: 'residentName', header: 'Resident / Deposit', render: (_, row) => <div><p className="font-medium">{row.residentName}</p><p className="text-xs text-muted-foreground">{row.depositId}</p></div> },
    { key: 'propertyId', header: 'Property', render: (value) => domain.propertyMap[value]?.name },
    { key: 'refundDate', header: 'Request Date', render: (value) => formatDate(value) },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'paymentMethod', header: 'Method' },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'completedAt', header: 'Refund Date', render: (value) => value ? formatDate(value.slice(0, 10)) : '—' },
    { key: 'actions', header: 'Actions', render: (_, row) => <Button asChild size="sm" variant="ghost"><Link to={`/payments/refunds/${row.id}`}>Review</Link></Button> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><PaymentsNav /><PageHeader actions={<div className="flex gap-2"><Button onClick={() => { exportCsv('security-deposit-refunds.csv', ['Refund', 'Resident', 'Deposit', 'Property', 'Amount', 'Method', 'Status', 'Request Date'], rows.map((item) => [item.id, item.residentName, item.depositId, domain.propertyMap[item.propertyId]?.name, item.amount, item.paymentMethod, item.status, item.refundDate])); toast.success('Refunds exported'); }} variant="secondary"><Download />Export</Button><Button asChild><Link to="/payments/refunds/add"><Plus />Create Refund</Link></Button></div>} description="Review, approve and complete local demo refunds against refundable deposits." title="Refunds" /><Card className="grid gap-3 p-4 sm:grid-cols-2"><SearchInput onChange={(event) => setSearch(event.target.value)} placeholder="Refund, deposit or resident" value={search} /><Select aria-label="Refund status" onChange={(event) => setStatus(event.target.value)} value={status}><option value="all">All statuses</option>{['Pending', 'Approved', 'Completed', 'Rejected', 'Cancelled'].map((item) => <option key={item}>{item}</option>)}</Select></Card><DataTable caption="Security deposit refunds" columns={columns} data={rows} emptyState={{ title: 'No refund requests', description: 'Create a refund from an eligible deposit.' }} getRowId={(row) => row.id} /></div>;
}
