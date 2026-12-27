import { StatusBadge } from '@/components/common/StatusBadge';

export function PropertyStatusBadge({ status }) {
  return <StatusBadge status={status === 'Draft' ? 'Draft' : status} />;
}
