import { Download, MoreHorizontal, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/DropdownMenu';
import { Select } from '@/components/ui/Select';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BillingNav } from '../components/BillingNav';
import { ChargeFormDialog } from '../components/ChargeFormDialog';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { exportRowsCsv } from '../utils/billingExport';

export function AdditionalChargesPage() {
  const domain = useBillingDomain();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');
  const [propertyId, setPropertyId] = useState('all');
  const [status, setStatus] = useState('all');
  const rows = domain.additionalCharges.filter((charge) => {
    const query = search.toLowerCase();
    return (!query || [charge.id, charge.name, charge.residentName].some((value) => String(value).toLowerCase().includes(query)))
      && (propertyId === 'all' || charge.propertyId === propertyId)
      && (status === 'all' || charge.status === status);
  });
  const save = (input) => {
    const result = editing ? domain.updateAdditionalCharge(editing.id, input) : domain.addAdditionalCharge(input);
    if (!result.ok) return toast.error(result.error);
    toast.success(editing ? 'Charge updated' : 'Charge added');
    setOpen(false);
    setEditing(null);
  };
  const remove = () => {
    const result = domain.deleteAdditionalCharge(deleting.id);
    if (!result.ok) toast.error(result.error); else toast.success('Draft charge deleted');
    setDeleting(null);
  };
  const columns = [
    { key: 'id', header: 'Charge ID', render: (value, row) => <div><p className="font-medium">{value}</p><p className="text-xs text-muted-foreground">{row.category ?? row.name}</p></div> },
    { key: 'name', header: 'Charge', render: (value, row) => <div><p className="font-medium">{value}</p><p className="text-xs text-muted-foreground">{row.description}</p></div> },
    { key: 'residentName', header: 'Resident / Scope', render: (value) => value || 'Property-wide' },
    { key: 'propertyId', header: 'Property', render: (value) => domain.propertyMap[value]?.name },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(value) },
    { key: 'periodStart', header: 'Period', render: (_, row) => row.periodStart ? `${formatDate(row.periodStart)} – ${formatDate(row.periodEnd)}` : '—' },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'createdAt', header: 'Created', render: (value) => formatDate(value.slice(0, 10)) },
    { key: 'actions', header: 'Actions', render: (_, row) => <DropdownMenu><DropdownMenuTrigger asChild><Button aria-label="Charge actions" size="icon" variant="ghost"><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent>{row.status !== 'Billed' ? <DropdownMenuItem onSelect={() => { setEditing(row); setOpen(true); }}>Edit charge</DropdownMenuItem> : null}<DropdownMenuItem onSelect={() => { const detail = `Charge ${row.id}\\n${row.name}\\n${row.description}\\n${formatCurrency(row.amount)}\\n${row.status}`; window.alert(detail); }}>View details</DropdownMenuItem>{row.status === 'Pending' ? <DropdownMenuItem onSelect={() => setDeleting(row)}>Delete draft</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><BillingNav /><PageHeader actions={<div className="flex gap-2"><Button onClick={() => { exportRowsCsv('additional-charges.csv', ['ID', 'Name', 'Resident', 'Property', 'Amount', 'Period', 'Status'], rows.map((row) => [row.id, row.name, row.residentName || 'Property-wide', domain.propertyMap[row.propertyId]?.name, row.amount, row.periodStart, row.status])); toast.success('Charges exported'); }} variant="secondary"><Download />Export</Button><Button onClick={() => { setEditing(null); setOpen(true); }}><Plus />Add Charge</Button></div>} description="Track resident-specific and property-wide charges before invoicing." title="Additional Charges" /><Card className="grid gap-3 p-4 sm:grid-cols-3"><SearchInput onChange={(event) => setSearch(event.target.value)} placeholder="Search charges" value={search} /><Select aria-label="Property filter" onChange={(event) => setPropertyId(event.target.value)} value={propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Select aria-label="Status filter" onChange={(event) => setStatus(event.target.value)} value={status}><option value="all">All statuses</option>{['Pending', 'Billed', 'Waived', 'Cancelled'].map((item) => <option key={item}>{item}</option>)}</Select></Card><DataTable caption="Additional charges" columns={columns} data={rows} emptyState={{ title: 'No charges found', description: 'Add a charge or adjust your filters.' }} getRowId={(row) => row.id} /><ChargeFormDialog initial={editing} onOpenChange={(value) => { setOpen(value); if (!value) setEditing(null); }} onSubmit={save} open={open} properties={domain.properties} residents={domain.residents} />  <ConfirmDialog onConfirm={remove} onOpenChange={(value) => !value && setDeleting(null)} open={Boolean(deleting)} title="Delete draft charge?" description="This pending draft charge will be permanently removed. Billed charges cannot be deleted." confirmLabel="Delete Charge" destructive /></div>;
}
