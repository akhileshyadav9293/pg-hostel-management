import { Download, Search } from 'lucide-react';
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

export function ReceiptsPage() {
  const domain = usePaymentDomain();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const rows = domain.receipts.filter((receipt) => (status === 'all' || receipt.status === status) && (!search || [receipt.receiptNumber, receipt.paymentId, receipt.residentName].some((value) => String(value).toLowerCase().includes(search.toLowerCase()))));
  const columns = [
    { key: 'receiptNumber', header: 'Receipt', render: (value, row) => <Link className="font-medium text-primary hover:underline" to={`/payments/receipts/${row.id}`}>{value}</Link> },
    { key: 'residentName', header: 'Resident / Payment', render: (_, row) => <div><p className="font-medium">{row.residentName}</p><p className="text-xs text-muted-foreground">{row.paymentId}</p></div> },
    { key: 'propertyId', header: 'Property', render: (value) => domain.propertyMap[value]?.name },
    { key: 'paymentDate', header: 'Payment Date', render: (value) => formatDate(value) },
    { key: 'paymentMethod', header: 'Method' },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <Button asChild size="sm" variant="ghost"><Link to={`/payments/receipts/${row.id}`}>Preview / Print</Link></Button> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><PaymentsNav /><PageHeader actions={<Button onClick={() => { exportCsv('payment-receipts.csv', ['Receipt', 'Payment', 'Resident', 'Date', 'Method', 'Amount', 'Status'], rows.map((row) => [row.receiptNumber, row.paymentId, row.residentName, row.paymentDate, row.paymentMethod, row.amount, row.status])); toast.success('Receipts exported'); }} variant="secondary"><Download />Export</Button>} description="Preview, search and reprint original payment receipts without duplicating transactions." title="Payment Receipts" /><Card className="grid gap-3 p-4 sm:grid-cols-2"><SearchInput onChange={(event) => setSearch(event.target.value)} placeholder="Receipt, payment or resident" value={search} /><Select aria-label="Receipt status" onChange={(event) => setStatus(event.target.value)} value={status}><option value="all">All statuses</option><option>Generated</option><option>Void</option><option>Cancelled</option></Select></Card><DataTable caption="Payment receipts" columns={columns} data={rows} emptyState={{ title: 'No receipts found', description: 'Receipts are generated from completed payments.' }} getRowId={(row) => row.id} /></div>;
}
