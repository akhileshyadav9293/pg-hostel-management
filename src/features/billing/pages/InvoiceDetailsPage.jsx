import { Download, Pencil, Printer } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { BillingNav } from '../components/BillingNav';
import { useBillingDomain } from '../hooks/useBillingDomain';
import { useBillingStore } from '../store/billingStore';
import { exportInvoicesCsv } from '../utils/billingExport';

export function InvoiceDetailsPage() {
  const { invoiceId } = useParams();
  const domain = useBillingDomain();
  const invoice = domain.getInvoiceById(invoiceId);
  const cancelInvoice = useBillingStore((state) => state.cancelInvoice);
  const [confirm, setConfirm] = useState(false);
  if (!invoice) return <Navigate replace to="/404" />;
  const resident = domain.residentMap[invoice.residentId];
  const property = domain.propertyMap[invoice.propertyId];
  const room = domain.roomDomain.roomMap[invoice.roomId];
  const bed = domain.roomDomain.beds.find((item) => item.id === invoice.bedId);
  const activities = domain.activities.filter((item) => item.invoiceId === invoice.id);
  const issue = () => {
    const result = useBillingStore.getState().issueInvoice(invoice.id);
    if (!result.ok) toast.error(result.error); else toast.success('Invoice issued');
  };
  return <div className="mx-auto max-w-5xl space-y-6">
    <BillingNav />
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold">{invoice.invoiceNumber}</h1><StatusBadge status={invoice.status} /></div><p className="mt-1 text-sm text-muted-foreground">{invoice.residentName} · {formatDate(invoice.periodStart)} – {formatDate(invoice.periodEnd)}</p></div>
      <div className="flex flex-wrap gap-2 print:hidden">{invoice.status === 'Draft' ? <><Button onClick={issue} variant="secondary">Issue Invoice</Button><Button asChild><Link to={`/billing/invoices/${invoice.id}/edit`}><Pencil />Edit</Link></Button></> : null}<Button onClick={() => exportInvoicesCsv([invoice])} variant="secondary"><Download />CSV</Button><Button onClick={() => window.print()} variant="secondary"><Printer />Print / PDF</Button></div>
    </div>
    <Card className="invoice-paper mx-auto max-w-[800px] bg-white p-6 text-slate-950 dark:bg-slate-950 dark:text-slate-100 sm:p-10">
      <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-7 sm:flex-row">
        <div><div className="flex items-center gap-3"><div className="grid size-12 place-items-center rounded-xl bg-indigo-600 text-xl font-bold text-white">H</div><div><h2 className="text-xl font-bold">{domain.settings.businessName || 'Haven PG & Hostel Management'}</h2><p className="text-xs text-slate-500">{domain.settings.businessAddress || 'Vijay Nagar, Indore, Madhya Pradesh, India'}</p></div></div><p className="mt-4 text-xs text-slate-500">{domain.settings.contactNumber || '+91 98765 43210'} · {domain.settings.businessEmail || 'billing@havenhostels.demo'}</p></div>
        <div className="text-left sm:text-right"><p className="text-xs uppercase tracking-[.18em] text-slate-500">Tax Invoice</p><p className="mt-1 text-2xl font-bold">{invoice.invoiceNumber}</p><p className="mt-1 text-sm text-slate-500">Date: {formatDate(invoice.invoiceDate)}</p><p className="text-sm font-medium">Due: {formatDate(invoice.dueDate)}</p></div>
      </div>
      <div className="grid gap-8 border-b border-slate-200 py-7 sm:grid-cols-2">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Bill To</p><p className="mt-2 font-semibold">{resident?.fullName ?? invoice.residentName}</p><p className="text-sm text-slate-500">{resident?.residentId} · {resident?.mobile}</p><p className="text-sm text-slate-500">{resident?.email}</p></div>
        <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Property / Stay</p><p className="mt-2 font-semibold">{property?.name}</p><p className="text-sm text-slate-500">{property?.addressLine1}, {property?.city}</p><p className="text-sm text-slate-500">Room {room?.number} · Bed {bed?.number}</p><p className="text-sm text-slate-500">Billing period: {formatDate(invoice.periodStart)} – {formatDate(invoice.periodEnd)}</p></div>
      </div>
      <div className="overflow-x-auto py-7"><table className="w-full min-w-[560px] text-sm"><thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-3">Description</th><th className="py-3">Category</th><th className="py-3 text-right">Qty</th><th className="py-3 text-right">Rate</th><th className="py-3 text-right">Amount</th></tr></thead><tbody>{invoice.lineItems.map((item) => <tr className="border-b border-slate-100" key={item.id}><td className="py-3 font-medium">{item.description}</td><td className="py-3 text-slate-500">{item.type}</td><td className="py-3 text-right">{item.quantity}</td><td className="py-3 text-right">{formatCurrency(item.unitPrice)}</td><td className="py-3 text-right font-medium">{formatCurrency(item.amount)}</td></tr>)}</tbody></table></div>
      <div className="flex justify-end"><dl className="w-full max-w-sm space-y-3 text-sm"><Summary label="Subtotal" value={invoice.subtotal} /><Summary label="Discount" value={invoice.discount} /><Summary label={`Tax (${invoice.taxRate}%)`} value={invoice.taxAmount} /><Summary label="Previous outstanding" value={Math.max(0, domain.getOutstandingBalance(invoice.residentId) - invoice.balance)} /><div className="border-t border-slate-200 pt-4"><Summary bold label="Total invoice amount" value={invoice.totalAmount} /></div><Summary label="Paid amount" value={invoice.paidAmount} /><Summary bold label="Balance due" value={invoice.balance} /></dl></div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-900"><span>Payment status</span><StatusBadge status={invoice.status} /></div>
      <div className="mt-8 border-t border-slate-200 pt-6 text-xs leading-6 text-slate-500"><p className="font-semibold text-slate-700 dark:text-slate-300">Terms & Conditions</p><p>{domain.settings.termsAndConditions || 'Rent is due on the stated due date. Charges and late fees are governed by the applicable property billing policy. This is a demo invoice; no actual payment processing is performed.'}</p><p className="mt-3">{domain.settings.invoiceFooter || 'Thank you for choosing Haven. Please retain this invoice for your records.'}</p></div>
    </Card>
    <Card className="p-5 print:hidden"><h2 className="font-semibold">Invoice Activity</h2><div className="mt-4 space-y-4">{activities.map((activity) => <div className="border-l-2 border-primary/20 pl-4" key={activity.id}><p className="text-sm font-medium">{activity.title}</p><p className="text-xs text-muted-foreground">{activity.description} · {formatDate(activity.at.slice(0, 10))}</p></div>)}{!activities.length ? <p className="text-sm text-muted-foreground">No billing activity for this invoice.</p> : null}</div></Card>
    {!['Cancelled', 'Voided', 'Paid'].includes(invoice.status) ? <div className="flex justify-end print:hidden"><Button onClick={() => setConfirm(true)} variant="destructive">Cancel Invoice</Button></div> : null}
    <ConfirmDialog confirmLabel="Cancel Invoice" description="The invoice will remain in history but will no longer contribute to outstanding dues or accept payments." onConfirm={() => { const result = cancelInvoice(invoice.id, 'Cancelled from invoice details.'); if (!result.ok) toast.error(result.error); else toast.success('Invoice cancelled'); setConfirm(false); }} onOpenChange={setConfirm} open={confirm} title="Cancel this invoice?" destructive />
  </div>;
}

function Summary({ label, value, bold }) {
  return <div className="flex justify-between gap-4"><dt className={bold ? 'font-semibold' : 'text-slate-500'}>{label}</dt><dd className={bold ? 'font-bold' : 'font-medium'}>{formatCurrency(value)}</dd></div>;
}
