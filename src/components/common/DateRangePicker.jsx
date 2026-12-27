import { CalendarDays } from 'lucide-react';

import { Input } from '@/components/ui/Input';

export function DateRangePicker({
  from,
  to,
  onFromChange,
  onToChange,
  min,
  max,
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <CalendarDays className="size-4" />
        Date range
      </span>
      <div className="flex items-center gap-2">
        <Input
          aria-label="Start date"
          className="w-auto"
          max={to || max}
          min={min}
          onChange={(event) => onFromChange?.(event.target.value)}
          type="date"
          value={from ?? ''}
        />
        <span className="text-xs text-muted-foreground">to</span>
        <Input
          aria-label="End date"
          className="w-auto"
          max={max}
          min={from || min}
          onChange={(event) => onToChange?.(event.target.value)}
          type="date"
          value={to ?? ''}
        />
      </div>
    </div>
  );
}
