import { cn } from '@/utils/cn';

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('ui-shimmer rounded-md bg-muted', className)}
      {...props}
    />
  );
}
