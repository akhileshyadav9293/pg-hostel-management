import { MoreHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/DropdownMenu';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

export function PaymentTable({ payments, domain, pagination, onCancel, compact = false, hiddenColumns = [] }) {
  const columns = [
    { key: 'id', header: 'Payment', render: (value, row) => <div><Link className="font-medium text-primary hover:underline" to={`/payments/${value}`}>{value}</Link><p className="text-xs text-muted-foreground">{row.receiptNumber}</p></div> },
    { key: 'residentName', header: 'Resident', render: (_, row) => <div><p className="font-medium">{row.residentName}</p><p className="text-xs text-muted-foreground">{domain.residentMap[row.residentId]?.residentId}</p></div> },
    { key: 'propertyId', header: 'Property / Room', render: (value, row) => <div><p>{domain.propertyMap[value]?.name}</p><p className="text-xs text-muted-foreground">Room {domain.roomDomain.roomMap[row.roomId]?.number ?? '—'} · Bed {domain.roomDomain.beds.find((bed) => bed.id === row.bedId)?.number ?? '—'}</p></div> },
    { key: 'category', header: 'Category' },
    { key: 'paymentDate', header: 'Date / Method', render: (value, row) => <div><p>{formatDate(value)}</p><p className="text-xs text-muted-foreground">{row.paymentMethod}</p></div> },
    { key: 'amount', header: 'Amount', render: (value) => <span className="font-medium">{formatCurrency(value)}</span> },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'collectedBy', header: 'Collected By' },
    { key: 'actions', header: 'Actions', render: (_, row) => <DropdownMenu><DropdownMenuTrigger asChild><Button aria-label={`Actions for ${row.id}`} size="icon" variant="ghost"><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem asChild><Link to={`/payments/${row.id}`}>View transaction</Link></DropdownMenuItem><DropdownMenuItem asChild><Link to={`/payments/receipts/${row.receiptId}`}>View receipt</Link></DropdownMenuItem>{['Pending', 'Failed'].includes(row.status) ? <DropdownMenuItem asChild><Link to={`/payments/${row.id}/edit`}>Edit payment</Link></DropdownMenuItem> : null}{row.status === 'Completed' ? <DropdownMenuItem onSelect={() => onCancel?.(row)}>Cancel / reverse</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu> },
  ];
  return <DataTable caption="Payment transactions" columns={(compact ? columns.filter((column) => !['collectedBy', 'actions'].includes(column.key)) : columns).filter((column) => !hiddenColumns.includes(column.key))} compact={compact} data={payments} emptyState={{ title: 'No payments found', description: 'Adjust filters or record a payment.' }} getRowId={(row) => row.id} pagination={pagination} />;
}
