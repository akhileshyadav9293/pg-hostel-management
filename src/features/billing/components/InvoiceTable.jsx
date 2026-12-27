import { MoreHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/DropdownMenu';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

export function InvoiceTable({ invoices, pagination, onCancel, compact = false }) {
  const columns = [
    { key: 'invoiceNumber', header: 'Invoice', render: (_, row) => <Link className="font-medium text-primary hover:underline" to={`/billing/invoices/${row.id}`}>{row.invoiceNumber}</Link> },
    { key: 'residentName', header: 'Resident', render: (_, row) => <div><p className="font-medium">{row.residentName}</p><p className="text-xs text-muted-foreground">{row.residentId}</p></div> },
    { key: 'periodStart', header: 'Billing Period', render: (_, row) => `${formatDate(row.periodStart)} – ${formatDate(row.periodEnd)}` },
    { key: 'invoiceDate', header: 'Invoice Date', render: (value) => formatDate(value) },
    { key: 'dueDate', header: 'Due Date', render: (value) => formatDate(value) },
    { key: 'totalAmount', header: 'Total', render: (value) => formatCurrency(value) },
    { key: 'paidAmount', header: 'Paid', render: (value) => formatCurrency(value) },
    { key: 'balance', header: 'Balance', render: (value) => <span className={value > 0 ? 'font-medium text-destructive' : ''}>{formatCurrency(value)}</span> },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, row) => <DropdownMenu><DropdownMenuTrigger asChild><Button aria-label={`Actions for ${row.invoiceNumber}`} size="icon" variant="ghost"><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem asChild><Link to={`/billing/invoices/${row.id}`}>View invoice</Link></DropdownMenuItem>{row.status === 'Draft' ? <DropdownMenuItem asChild><Link to={`/billing/invoices/${row.id}/edit`}>Edit draft</Link></DropdownMenuItem> : null}{!['Cancelled', 'Paid', 'Voided'].includes(row.status) ? <DropdownMenuItem onSelect={() => onCancel?.(row)}>Cancel invoice</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu> },
  ];
  return <DataTable caption="Invoices" columns={compact ? columns.filter((column) => !['residentName'].includes(column.key)) : columns} compact={compact} data={invoices} emptyState={{ title: 'No invoices found', description: 'Adjust the filters or create a new invoice.' }} getRowId={(row) => row.id} pagination={pagination} />;
}
