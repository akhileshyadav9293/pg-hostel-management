import { cn } from '@/utils/cn';

const success =
  'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300';
const warning =
  'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300';
const danger = 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300';
const info =
  'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300';
const neutral =
  'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300';

const statusStyles = {
  active: success,
  completed: success,
  confirmed: success,
  resolved: success,
  available: success,
  occupied: info,
  maintenance: danger,
  pending: warning,
  open: warning,
  medium: warning,
  'in progress': info,
  overdue: danger,
  cancelled: danger,
  failed: danger,
  high: danger,
  low: neutral,
  inactive: neutral,
  enquiry: info,
  reserved: warning,
  'notice period': warning,
  'checked out': neutral,
  blacklisted: danger,
  scheduled: info,
  inspected: success,
  'settlement pending': warning,
  'checkout requested': warning,
  'checkout scheduled': warning,
  'inspection pending': warning,
  'inspection completed': success,
  draft: neutral,
  paid: success,
  'partially paid': warning,
  unpaid: warning,
  voided: danger,
  billed: info,
  waived: neutral,
  due: warning,
  reversed: danger,
  void: neutral,
  generated: success,
  approved: success,
  rejected: danger,
  processing: info,
  'pending approval': warning,
  settled: success,
  'deposit liability': warning,
  refundable: info,
  'revenue collection': success,
};

export function StatusBadge({ status, className }) {
  const normalizedStatus = status?.toLowerCase() ?? 'inactive';

  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
        statusStyles[normalizedStatus] ?? (normalizedStatus.endsWith('d overdue') ? statusStyles.overdue : statusStyles.inactive),
        className,
      )}
    >
      <span className="mr-1.5 size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
