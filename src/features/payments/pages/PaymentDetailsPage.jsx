import { Pencil, Printer, RefreshCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/date';

import { PaymentsNav } from '../components/PaymentsNav';
import { PaymentReceipt } from '../components/PaymentReceipt';
import { usePaymentDomain } from '../hooks/usePaymentDomain';

const tabs = ['Overview', 'Resident Information', 'Invoice Allocation', 'Payment Information', 'Receipt', 'Activity History'];

export function PaymentDetailsPage() {
  const { paymentId } = useParams();
  const domain = usePaymentDomain();
  const payment = domain.getPaymentById(paymentId);
  const [tab, setTab] = useState('Overview');
  const [confirm, setConfirm] = useState(false);
  if (!payment) return <Navigate replace to="/404" />;
  const resident = domain.residentMap[payment.residentId];
  const property = domain.propertyMap[payment.propertyId];
  const room = domain.roomDomain.roomMap[payment.roomId];
  const bed = domain.roomDomain.beds.find((item) => item.id === payment.bedId);
  const allocations = domain.allocations.filter((item) => item.paymentId === payment.id);
  const receipt = domain.receipts.find((item) => item.paymentId === payment.id);
  const activities = domain.activities.filter((item) => item.paymentId === payment.id);
  const invoice = domain.invoices.find((item) => item.id === payment.invoiceId);
  const depositCollection = domain.depositCollections.find((item) => item.paymentId === payment.id);
  return <div className="mx-auto max-w-6xl space-y-6"><PaymentsNav /><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold">{payment.id}</h1><StatusBadge status={payment.status} /></div><p className="mt-1 text-sm text-muted-foreground">{payment.residentName} · {formatCurrency(payment.amount)} · {formatDate(payment.paymentDate)}</p></div>  <div className="flex flex-wrap gap-2 print:hidden">{payment.status === 'Pending' ? <Button asChild variant="secondary"><Link to={`/payments/${payment.id}/edit`}><Pencil />Edit</Link></Button> : null}{receipt ? <Button asChild variant="secondary"><Link to={`/payments/receipts/${receipt.id}`}><Printer />Print Receipt</Link></Button> : null}{depositCollection ? <Button asChild variant="secondary"><Link to={`/payments/refunds/add?deposit=${depositCollection.depositId}`}>Record Refund</Link></Button> : null}{payment.status === 'Completed' ? <Button onClick={() => setConfirm(true)} variant="destructive"><RefreshCcw />Cancel / Reverse</Button> : null}</div></div><div className="flex overflow-x-auto rounded-xl border border-border bg-card p-1 print:hidden" role="tablist">{tabs.map((item) => <button aria-selected={tab === item} className={cn('shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium', tab === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={item} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}</div>
    {tab === 'Overview' ? <Card className="p-5"><h2 className="font-semibold">Transaction Overview</h2><InfoGrid values={[['Payment ID', payment.id], ['Receipt', receipt?.receiptNumber ?? '—'], ['Category', payment.category], ['Amount', formatCurrency(payment.amount)], ['Method', payment.paymentMethod], ['Date', formatDate(payment.paymentDate)], ['Reference', payment.transactionReference || payment.reference || '—'], ['Collected By', payment.collectedBy], ['Property', property?.name], ['Room / Bed', `${room?.number ?? '—'} / ${bed?.number ?? '—'}`], ['Status', payment.status], ['Notes', payment.notes || '—']]} /></Card> : null}
    {tab === 'Resident Information' ? <Card className="p-5"><h2 className="font-semibold">Resident Information</h2><InfoGrid values={[['Name', resident?.fullName], ['Resident ID', resident?.residentId], ['Mobile', resident?.mobile], ['Email', resident?.email], ['Resident Status', resident?.status], ['Profile', <Link className="text-primary hover:underline" to={`/residents/${resident?.id}`}>View resident</Link>]]} /></Card> : null}
    {tab === 'Invoice Allocation' ? <Card className="p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Invoice Allocation</h2>{invoice ? <Button asChild size="sm" variant="ghost"><Link to={`/billing/invoices/${invoice.id}`}>View invoice</Link></Button> : null}</div><div className="mt-5 divide-y divide-border">{allocations.map((item) => <div className="grid gap-3 py-4 sm:grid-cols-4" key={item.id}><div><p className="text-xs text-muted-foreground">Invoice</p><p className="font-medium">{item.invoiceId}</p></div><div><p className="text-xs text-muted-foreground">Allocated</p><p className="font-medium">{formatCurrency(item.amount)}</p></div><div><p className="text-xs text-muted-foreground">Date</p><p className="font-medium">{formatDate(item.allocatedAt.slice(0, 10))}</p></div><StatusBadge status={item.status} /></div>)}{!allocations.length ? <p className="py-5 text-sm text-muted-foreground">No invoice allocation. This payment contains an advance or standalone balance.</p> : null}</div><p className="mt-4 text-sm text-muted-foreground">Unallocated: <strong className="text-foreground">{formatCurrency(domain.getUnallocatedAmount(payment.id))}</strong></p></Card> : null}
    {tab === 'Payment Information' ? <Card className="p-5"><h2 className="font-semibold">Payment Information</h2><InfoGrid values={[['Method', payment.paymentMethod], ['Reference', payment.transactionReference || payment.reference], ['Bank', payment.bankName || '—'], ['Cheque', payment.chequeNumber || '—'], ['UPI Reference', payment.upiReference || '—'], ['Account Reference', payment.accountReference || '—'], ['Created', formatDate(payment.createdAt.slice(0, 10))], ['Cancellation Reason', payment.cancellationReason || '—']]} /></Card> : null}
    {tab === 'Receipt' ? receipt ? <PaymentReceipt bed={bed} payment={payment} property={property} receipt={receipt} resident={resident} room={room} settings={domain.settings} /> : <Card className="p-5 text-sm text-muted-foreground">No receipt is available for this payment.</Card> : null}
    {tab === 'Activity History' ? <Card className="p-5"><h2 className="font-semibold">Activity History</h2><div className="mt-4 divide-y divide-border">{activities.map((item) => <div className="py-4" key={item.id}><p className="text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.description} · {formatDate(item.at.slice(0, 10))}</p></div>)}{!activities.length ? <p className="py-4 text-sm text-muted-foreground">No payment activity found.</p> : null}</div></Card> : null}
    <ConfirmDialog confirmLabel="Reverse Payment" description="A reversal entry will preserve this transaction history and remove its invoice contribution." onConfirm={() => { const result = domain.reversePayment(payment.id, 'Reversed by property manager.'); if (!result.ok) toast.error(result.error); else toast.success('Payment reversed'); setConfirm(false); }} onOpenChange={setConfirm} open={confirm} title="Reverse this payment?" destructive /></div>;
}

function InfoGrid({ values }) {
  return <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{values.map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value || '—'}</dd></div>)}</dl>;
}
