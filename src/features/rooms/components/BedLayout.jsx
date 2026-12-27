import { BedDouble, UserRound } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const statusStyles = {
  Available: 'border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200',
  Occupied: 'border-blue-200 bg-blue-50/80 text-blue-800 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-200',
  Reserved: 'border-amber-200 bg-amber-50/80 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200',
  Maintenance: 'border-red-200 bg-red-50/80 text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200',
  Inactive: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function BedCard({ bed, onClick, compact = false }) {
  return (
    <button
      className={cn(
        'rounded-xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        statusStyles[bed.status] ?? statusStyles.Inactive,
      )}
      onClick={() => onClick?.(bed)}
      type="button"
    >
      <div className="flex items-start justify-between gap-2">
        <BedDouble className={cn('size-6', compact && 'size-5')} />
        <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-semibold dark:bg-black/20">{bed.status}</span>
      </div>
      <p className="mt-3 text-sm font-semibold">Bed {bed.bedNumber ?? bed.number}</p>
      <p className="font-mono text-[10px] opacity-75">{bed.code}</p>
      {!compact && bed.allocation?.residentName ? (
        <p className="mt-2 flex items-center gap-1.5 truncate text-xs">
          <UserRound className="size-3" />
          <span className="truncate">{bed.allocation.residentName}</span>
        </p>
      ) : null}
    </button>
  );
}

export function BedLayout({ beds, onSelect }) {
  if (!beds.length) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">No beds match the current filters.</Card>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {beds.map((bed) => <BedCard bed={bed} key={bed.id} onClick={onSelect} />)}
    </div>
  );
}
