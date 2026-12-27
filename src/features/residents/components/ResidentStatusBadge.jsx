import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/utils/cn';

export function ResidentStatusBadge({ status, className }) {
  return <StatusBadge className={cn(className)} status={status} />;
}
