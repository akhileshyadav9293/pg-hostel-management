import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';

import { PaymentsNav } from '../components/PaymentsNav';
import { usePaymentDomain } from '../hooks/usePaymentDomain';

export function RefundDetailsPage() {
  const { refundId } = useParams();
  const domain = usePaymentDomain();
  const refund = domain.getRefundById(refundId);
  const [confirm, setConfirm] = useState('');
  if (!refund) return <Navigate replace to="/404" />;
  const deposit = domain.getDepositById(refund.depositId);
  const run = (action) => {
    const result = action === 'approve'
      ? domain.approveRefund(refund.id, 'Approved by property manager.')
      : action === 'reject'
        ? domain.rejectRefund(refund.id, 'Rejected during settlement review.')
        : action === 'complete'
          ? domain.completeRefund(refund.id, refund.reference || `DEMO-${refund.id}`)
          : domain.cancelRefund(refund.id, 'Refund request cancelled.');
    if (!result.ok) toast.error(result.error); else toast.success(`Refund ${action === 'complete' ? 'completed' : `${action}d`}`);
    setConfirm('');
  };
  return <div className="mx-auto max-w-4xl space-y-6"><PaymentsNav /><div className="flex flex-col gap-4 sm:flex-row sm:justify-between"><div><div className="flex items-center gap-2"><h1 className="text-2xl font-semibold">{refund.id}</h1><StatusBadge status={refund.status} /></div><p className="mt-1 text-sm text-muted-foreground">{refund.residentName} · {domain.propertyMap[refund.propertyId]?.name}</p></div><div className="flex flex-wrap gap-2">{refund.status === 'Pending' ? <><Button onClick={() => setConfirm('approve')}>Approve</Button><Button onClick={() => setConfirm('reject')} variant="secondary">Reject</Button></> : null}{refund.status === 'Approved' ? <Button onClick={() => setConfirm('complete')}>Complete Demo Refund</Button> : null}{['Pending', 'Approved'].includes(refund.status) ? <Button onClick={() => setConfirm('cancel')} variant="destructive">Cancel</Button> : null}</div></div><div className="grid gap-5 sm:grid-cols-2"><Card className="p-5"><h2 className="font-semibold">Refund Details</h2><dl className="mt-5 grid gap-4">{[['Deposit', <Link className="text-primary hover:underline" to={`/payments/security-deposits/${refund.depositId}`}>{refund.depositId}</Link>], ['Requested Amount', formatCurrency(refund.amount)], ['Method', refund.paymentMethod], ['Reference', refund.reference || '—'], ['Request Date', formatDate(refund.refundDate)], ['Approved At', refund.approvedAt ? formatDate(refund.approvedAt.slice(0, 10)) : '—'], ['Completion Date', refund.completedAt ? formatDate(refund.completedAt.slice(0, 10)) : '—'], ['Notes', refund.notes || '—']].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl></Card><Card className="p-5"><h2 className="font-semibold">Deposit Settlement</h2><p className="mt-4 text-3xl font-semibold">{formatCurrency(domain.calculateRefundableAmount(deposit.id))}</p><p className="text-xs text-muted-foreground">Current refundable balance</p><p className="mt-5 text-sm leading-6 text-muted-foreground">Completed refunds reduce the deposit balance. Pending, rejected or cancelled requests do not. Completing the same refund twice is blocked.</p></Card></div><ConfirmDialog description={`Confirm ${confirm} for ${refund.id}. This updates local demo records only; no real transfer occurs.`} onConfirm={() => run(confirm)} onOpenChange={(open) => !open && setConfirm('')} open={Boolean(confirm)} title={`${confirm || 'Update'} refund?`} confirmLabel={confirm === 'complete' ? 'Complete Refund' : 'Confirm'} destructive={['reject', 'cancel'].includes(confirm)} /></div>;
}
