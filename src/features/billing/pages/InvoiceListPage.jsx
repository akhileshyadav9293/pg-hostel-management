import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';

import { BillingNav } from '../components/BillingNav';
import { InvoiceTable } from '../components/InvoiceTable';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { useInvoiceFilters } from '../hooks/useInvoiceFilters';
import { useBillingStore } from '../store/billingStore';
import { exportInvoicesCsv } from '../utils/billingExport';

export function InvoiceListPage() {
  const domain = useBillingDomain();
  const [params] = useSearchParams();
  const requestedResident = params.get('resident') ?? '';
  const sourceInvoices = requestedResident
    ? domain.invoices.filter((invoice) => invoice.residentId === requestedResident)
    : domain.invoices;
  const controls = useInvoiceFilters(sourceInvoices);
  const cancelInvoice = useBillingStore((state) => state.cancelInvoice);
  const [selected, setSelected] = useState(null);
  return <div className="mx-auto max-w-[1600px] space-y-6">
    <BillingNav />
    <PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => { exportInvoicesCsv(controls.filtered); toast.success('Invoices exported'); }} variant="secondary"><Download />Export CSV</Button><Button asChild><Link to="/billing/invoices/add"><Plus />New Invoice</Link></Button></div>} description="Search, review, edit and export resident invoices." title="Invoices" />
    <Card className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5"><div className="xl:col-span-1"><SearchInput onChange={(event) => controls.setSearch(event.target.value)} placeholder="Invoice, resident or mobile" value={controls.search} /></div><Select aria-label="Property filter" onChange={(event) => controls.setFilter('propertyId', event.target.value)} value={controls.filters.propertyId}><option value="all">All properties</option>{domain.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Select aria-label="Status filter" onChange={(event) => controls.setFilter('status', event.target.value)} value={controls.filters.status}><option value="all">All statuses</option>{['Draft', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'].map((item) => <option key={item}>{item}</option>)}</Select><input aria-label="Billing month" className="h-10 rounded-lg border border-input bg-transparent px-3 text-sm" onChange={(event) => controls.setFilter('month', event.target.value)} type="month" value={controls.filters.month} /><Select aria-label="Sort invoices" onChange={(event) => controls.setFilter('sort', event.target.value)} value={controls.filters.sort}><option value="invoiceDate-desc">Newest invoice</option><option value="invoiceDate-asc">Oldest invoice</option><option value="dueDate-asc">Due date</option><option value="totalAmount-desc">Highest amount</option></Select><Button className="sm:col-span-2 xl:col-span-5 xl:justify-self-end" onClick={controls.clear} size="sm" variant="ghost">Clear filters</Button></Card>
    <InvoiceTable invoices={controls.rows} onCancel={setSelected} pagination={controls.pagination} />
    <ConfirmDialog confirmLabel="Cancel Invoice" description={`Cancel ${selected?.invoiceNumber ?? 'this invoice'}? It will be retained in billing history and cannot receive new payment allocations.`} onConfirm={() => { const result = cancelInvoice(selected.id, 'Cancelled by property manager.'); if (!result.ok) toast.error(result.error); else toast.success('Invoice cancelled'); setSelected(null); }} onOpenChange={(open) => !open && setSelected(null)} open={Boolean(selected)} title="Cancel invoice?" destructive />
  </div>;
}
