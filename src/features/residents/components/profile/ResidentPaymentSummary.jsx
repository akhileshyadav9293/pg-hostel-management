import { Banknote, CalendarDays, IndianRupee, Landmark } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { usePaymentStore } from '@/features/payments/store/paymentStore';
import { formatDate } from '@/utils/date';
import { StatusBadge } from '@/components/common/StatusBadge';

export function ResidentPaymentSummary({ resident }) {
  const payments = usePaymentStore((state) => state.getResidentPaymentHistory(resident.id));
  const revenue = payments.payments.filter((item) => item.status === 'Completed' && item.category !== 'Security Deposit').reduce((sum, item) => sum + item.amount, 0);
  return <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={IndianRupee} title="Monthly Rent" value={formatCurrency(resident.monthlyRent ?? 0)} /><StatCard icon={Landmark} title="Deposit Records" value={payments.deposits.length} /><StatCard icon={Banknote} title="Total Collections" value={formatCurrency(revenue)} /><StatCard icon={CalendarDays} title="Rent Due Date" value={`${resident.rentDueDate ?? 5}th of month`} /></div><Card className="p-5"><h3 className="font-semibold">Payment History</h3><div className="mt-4 divide-y divide-border">{payments.payments.slice(0, 8).map((payment) => <div className="flex items-center justify-between gap-3 py-3" key={payment.id}><div><p className="text-sm font-medium">{payment.id} · {payment.category}</p><p className="text-xs text-muted-foreground">{formatDate(payment.paymentDate)} · {payment.paymentMethod}</p></div><div className="text-right"><p className="text-sm font-semibold">{formatCurrency(payment.amount)}</p><StatusBadge status={payment.status} /></div></div>)}</div>{!payments.payments.length ? <EmptyState description="No payment transactions have been recorded." icon={IndianRupee} title="No payment history" /> : null}</Card></div>;
}
