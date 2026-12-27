import { formatPercent } from '@/features/dashboard/utils/formatters';
import { cn } from '@/utils/cn';

export function OccupancyBar({ occupied, total, label, className }) {
  const rate = total ? (occupied / total) * 100 : 0;
  return (
    <div className={cn('min-w-32', className)}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label ?? `${occupied}/${total}`}</span>
        <span className="font-medium">{formatPercent(rate)}</span>
      </div>
      <div
        aria-label={`Occupancy ${formatPercent(rate)}`}
        aria-valuemax={100}
        aria-valuenow={Math.round(rate)}
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${rate}%` }} />
      </div>
    </div>
  );
}
