import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/date';

import { PAYMENT_METHODS } from '../../constants/dashboardConstants';
import { formatCurrency } from '../../utils/formatters';
import { DashboardTable } from './DashboardTable';

const searchKeys = ['id', 'residentName', 'property'];

const filter = {
  key: 'method',
  label: 'Payment method',
  allLabel: 'All methods',
  options: PAYMENT_METHODS,
};

const emptyState = {
  title: 'No payments in this period',
  description: 'Choose a wider date range to see more transactions.',
};

const columns = [
  { key: 'id', header: 'Transaction ID', render: (value) => <span className="font-medium">{value}</span> },
  { key: 'residentName', header: 'Resident' },
  { key: 'date', header: 'Payment Date', render: (value) => formatDate(value) },
  { key: 'method', header: 'Payment Method' },
  { key: 'amount', header: 'Amount', render: (value) => formatCurrency(value) },
  { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
];

export function RecentPayments({ payments }) {
  return (
    <DashboardTable
      columns={columns}
      description="Transactions dated in the selected period"
      emptyState={emptyState}
      filter={filter}
      rows={payments}
      searchKeys={searchKeys}
      searchPlaceholder="Search transaction or resident"
      title="Recent Payments"
    />
  );
}
