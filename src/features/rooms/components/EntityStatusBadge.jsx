import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/utils/cn';

const map = {
  Available: 'Active',
  Occupied: 'In Progress',
  Reserved: 'Pending',
  Maintenance: 'Overdue',
  Inactive: 'Inactive',
  'Partially Occupied': 'Pending',
};

export function EntityStatusBadge({ status, className }) {
  return <StatusBadge className={cn(className)} status={map[status] ? status : status} />;
}
