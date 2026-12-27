import { useId } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { formatDate } from '@/utils/date';

import { UPCOMING_CHECKOUT_DAYS } from '../../constants/dashboardConstants';
import { formatCurrency } from '../../utils/formatters';
import { WidgetHeader } from '../WidgetCard';

const ROW_LIMIT = 6;

const residentColumns = [
  { key: 'residentName', header: 'Resident Name', render: (value) => <span className="font-medium">{value}</span> },
  { key: 'property', header: 'Property' },
  { key: 'roomNumber', header: 'Room / Bed', render: (value, row) => `${value} / ${row.bedLabel}` },
];

const checkInColumns = [
  ...residentColumns,
  { key: 'checkInDate', header: 'Check-in Date', render: (value) => formatDate(value) },
  { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
];

const checkOutColumns = [
  ...residentColumns,
  { key: 'checkOutDate', header: 'Check-out Date', render: (value) => formatDate(value) },
  {
    key: 'dues',
    header: 'Pending Dues',
    render: (value) =>
      value ? (
        <span className="font-medium text-destructive dark:text-red-400">{formatCurrency(value)}</span>
      ) : (
        <span className="text-muted-foreground">No dues</span>
      ),
  },
];

function MovementTable({ title, rows, columns, description, emptyState }) {
  const titleId = useId();
  const shown = rows.slice(0, ROW_LIMIT);
  const count = rows.length > ROW_LIMIT ? `Showing ${ROW_LIMIT} of ${rows.length}` : `${rows.length} total`;

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <DataTable
        caption={title}
        className="h-full"
        columns={columns}
        compact
        data={shown}
        emptyState={emptyState}
        getRowId={(row) => row.id}
        toolbar={<WidgetHeader description={`${description} · ${count}`} id={titleId} title={title} />}
      />
    </section>
  );
}

export function RecentCheckIns({ checkIns }) {
  return (
    <MovementTable
      columns={checkInColumns}
      description="In the selected period"
      emptyState={{ title: 'No check-ins', description: 'No residents moved in during this period.' }}
      rows={checkIns}
      title="Recent Check-ins"
    />
  );
}

export function UpcomingCheckOuts({ checkOuts }) {
  return (
    <MovementTable
      columns={checkOutColumns}
      description={`Next ${UPCOMING_CHECKOUT_DAYS} days`}
      emptyState={{ title: 'No upcoming check-outs', description: 'Nobody is scheduled to move out soon.' }}
      rows={checkOuts}
      title="Upcoming Check-outs"
    />
  );
}
