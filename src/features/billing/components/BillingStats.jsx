import { BadgeIndianRupee, CircleDollarSign, FileCheck2, FileClock, FileText, Receipt, TrendingDown, UsersRound } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

export function BillingStats({ summary, invoices, outstandingResidents }) {
  const active = invoices.filter((invoice) => !['Draft', 'Cancelled', 'Voided'].includes(invoice.status));
  const total = active.length || 1;
  const collection = summary.totalInvoiced ? (summary.totalPaid / summary.totalInvoiced) * 100 : 0;
  const cards = [
    ['Total Billed', formatCurrency(summary.totalInvoiced), BadgeIndianRupee, 'Finalized invoices only'],
    ['Collected', formatCurrency(summary.totalPaid), CircleDollarSign, `${collection.toFixed(1)}% collection`],
    ['Pending', formatCurrency(summary.outstandingBalance), FileClock, `${active.filter((item) => item.balance > 0).length} open invoices`],
    ['Overdue', formatCurrency(summary.overdueAmount), TrendingDown, `${summary.overdueCount} overdue invoices`],
    ['Total Invoices', summary.invoiceCount, FileText, `${active.length} finalized`],
    ['Paid Invoices', summary.paidCount, FileCheck2, `${Math.round((summary.paidCount / total) * 100)}% paid`],
    ['Partially Paid', active.filter((item) => item.status === 'Partially Paid').length, Receipt, 'Payment allocations'],
    ['Unpaid / Overdue', active.filter((item) => ['Unpaid', 'Overdue'].includes(item.status)).length, UsersRound, `${outstandingResidents.length} residents`],
  ];
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([title, value, icon, description]) => <StatCard description={description} icon={icon} key={title} title={title} value={value} />)}</div>;
}
