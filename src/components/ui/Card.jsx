import { cn } from '@/utils/cn';

export function Card({ className, ...props }) {
  return (
    <div
      className={cn('ui-card rounded-xl border border-border bg-card text-card-foreground', className)}
      {...props}
    />
  );
}
