import { Banknote, CircleDollarSign, Clock3, HandCoins, RotateCcw, ShieldCheck, TriangleAlert, WalletCards } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

export function PaymentStats({ summary }) {
  const cards = [
    ['Total Collections', formatCurrency(summary.totalCollections ?? 0), CircleDollarSign, 'Completed non-deposit revenue'],
    ['Today', formatCurrency(summary.todayCollection ?? 0), Banknote, 'Active transactions today'],
    ['This Month', formatCurrency(summary.monthCollection ?? 0), WalletCards, 'Current billing month'],
    ['Pending Payments', formatCurrency(summary.pendingAmount ?? 0), Clock3, 'Due invoice balances'],
    ['Partially Paid', formatCurrency(summary.partiallyPaidAmount ?? 0), HandCoins, 'Open allocated balances'],
    ['Failed Transactions', summary.failedCount ?? 0, TriangleAlert, 'No collection impact'],
    ['Total Refunds', formatCurrency(summary.totalRefunds ?? 0), RotateCcw, 'Completed refunds only'],
    ['Deposits Held', formatCurrency(summary.depositsHeld ?? 0), ShieldCheck, 'Refundable liabilities'],
  ];
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([title, value, icon, description]) => <StatCard description={description} icon={icon} key={title} title={title} value={value} />)}</div>;
}
