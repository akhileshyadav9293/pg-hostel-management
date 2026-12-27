import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/date';

import { PENDING_RENT_STATUSES } from '../../constants/dashboardConstants';
import { formatCurrency } from '../../utils/formatters';
import { DashboardTable } from './DashboardTable';

const searchKeys = ['residentName', 'property', 'roomNumber'];

const filter = {
  key: 'status',
  label: 'Payment status',
  allLabel: 'All statuses',
  options: PENDING_RENT_STATUSES,
};

const emptyState = {
  title: 'No pending rent',
  description: 'All issued rent had been collected by this date.',
};

const columns = [
  { key: 'residentName', header: 'Resident Name', render: (value) => <span className="font-medium">{value}</span> },
  { key: 'property', header: 'Property' },
  { key: 'roomNumber', header: 'Room Number' },
  { key: 'amount', header: 'Rent Amount', render: (value) => formatCurrency(value) },
  { key: 'dueDate', header: 'Due Date', render: (value) => formatDate(value) },
  { key: 'pendingDays', header: 'Pending Days', render: (value) => `${value} ${value === 1 ? 'day' : 'days'}` },
  { key: 'status', header: 'Payment Status', render: (value) => <StatusBadge status={value} /> },
];

export function PendingRent({ invoices, asOf }) {
  return (
    <DashboardTable
      action={
        <Button asChild size="sm" variant="secondary">
          <Link to="/billing">
            View All
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      }
      columns={columns}
      description={`Unpaid rent as of ${formatDate(asOf)}`}
      emptyState={emptyState}
      filter={filter}
      rows={invoices}
      searchKeys={searchKeys}
      searchPlaceholder="Search resident, property or room"
      title="Pending Rent Collection"
    />
  );
}
