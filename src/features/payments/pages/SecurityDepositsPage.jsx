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

export function SecurityDepositsPage() {
  const domain = usePaymentDomain();
  const [search, setSearch] = useState('');
  const [propertyId, setPropertyId] = useState('all');
  const [status, setStatus] = useState('all');
  const rows = domain.securityDeposits.filter((deposit) => (propertyId === 'all' || deposit.propertyId === propertyId) && (status === 'all' || deposit.status === status) && (!search || [deposit.id, deposit.residentName, domain.residentMap[deposit.residentId]?.residentId].some((value) => String(value).toLowerCase().includes(search.toLowerCase()))));
  const balance = (deposit) => domain.calculateDepositBalance(deposit.id);
  const totals = {
    collected: domain.depositCollections.filter((item) => item.status === 'Collected').reduce((sum, item) => sum + item.amount, 0),
    deductions: domain.depositDeductions.filter((item) => item.status === 'Approved').reduce((sum, item) => sum + item.amount, 0),
    refunds: domain.refunds.filter((item) => item.status === 'Completed').reduce((sum, item) => sum + item.amount, 0),
    refundable: rows.reduce((sum, item) => sum + balance(item), 0),
  };
  const columns = [
    { key: 'id', header: 'Deposit', render: (value, row) => <div><Link className="font-medium text-primary" to={`/payments/security-deposits/${value}`}>{value}</Link><p className="text-xs text-muted-foreground">{row.residentName}</p></div> },
    { key: 'residentId', header: 'Resident ID', render: (value) => domain.residentMap[value]?.residentId },
    { key: 'propertyId', header: 'Property / Room', render: (value, row) => <div>{domain.propertyMap[value]?.name}<p className="text-xs text-muted-foreground">{domain.roomDomain.roomMap[row.roomId]?.number ?? '—'} / {domain.roomDomain.beds.find((bed) => bed.id === row.bedId)?.number ?? '—'}</p></div> },
    { key: 'depositDate', header: 'Collected', render: (value) => formatDate(value) },
    { key: 'expectedAmount', header: 'Deposit', render: (value) => formatCurrency(value) },
    { key: 'deductions', header: 'Approved Deductions', render: (_, row) => formatCurrency(domain.depositDeductions.filter((item) => item.depositId === row.id && item.status === 'Approved').reduce((sum, item) => sum + item.amount, 0)) },
    { key: 'refunded', header: 'Refunded', render: (_, row) => formatCurrency(domain.refunds.filter((item) => item.depositId === row.id && item.status === 'Completed').reduce((sum, item) => sum + item.amount, 0)) },
    { key: 'balance', header: 'Remaining', render: (_, row) => formatCurrency(balance(row)) },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <Button asChild size="sm" variant="ghost"><Link to={`/payments/security-deposits/${row.id}`}>Manage</Link></Button> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><PaymentsNav /><PageHeader actions={<div className="flex gap-2"><Button onClick={() => { exportCsv('security-deposits.csv', ['Deposit', 'Resident', 'Property', 'Expected', 'Balance', 'Status'], rows.map((row) => [row.id, row.residentName, domain.propertyMap[row.propertyId]?.name, row.expectedAmount, balance(row), row.status])); toast.success('Deposits exported'); }} variant="secondary"><Download />Export</Button><Button asChild><Link to="/payments/security-deposits/add"><Plus />Collect Deposit</Link></Button></div>} description="Track refundable deposits, approved deductions and completed refunds separately from income." title="Security Deposits" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[['Deposits Collected', totals.collected], ['Deposits Held', totals.refundable], ['Refundable Balance', totals.refundable], ['Approved Deductions', totals.deductions], ['Completed Refunds', totals.refunds]].map(([label, value]) => <Card className="p-5" key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{formatCurrency(value)}</p></Card>)}</div><Card className="grid gap-3 p-4 sm:grid-cols-3"><SearchInput onChange={(event) => setSearch(event.target.value)} placeholder="Deposit, resident or ID" value={search} /><Select aria-label="Property" onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Select aria-label="Status" onChange={(event) => setStatus(event.target.value)} value={status}><option value="all">All statuses</option><option>Active</option><option>Settled</option><option>Cancelled</option></Select></Card><DataTable caption="Security deposits" columns={columns} data={rows} emptyState={{ title: 'No deposits found', description: 'Collect a security deposit for a resident.' }} getRowId={(row) => row.id} /></div>;
}
