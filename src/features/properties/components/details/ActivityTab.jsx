import { CalendarPlus, CircleCheck, Pencil, Power, WalletCards } from 'lucide-react';

import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';

import { relativeDate } from '../../utils/propertyUtils';

const icons = {
  created: CalendarPlus,
  updated: Pencil,
  status: Power,
  booking: CircleCheck,
  payment: WalletCards,
};

export function ActivityTab({ property }) {
  const activities = property.activities ?? [];
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-semibold">Activity History</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">A chronological audit trail for this property.</p>
      {activities.length ? (
        <ol className="relative mt-6 space-y-6 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-border">
          {activities.map((entry) => {
            const Icon = icons[entry.type] ?? CircleCheck;
            return (
              <li className="relative flex gap-4" key={entry.id}>
                <span className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-4 border-card bg-primary/15 text-primary">
                  <Icon className="size-3.5" />
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-medium">{entry.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{entry.description}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{entry.by} · {relativeDate(entry.at)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : <EmptyState description="Changes to this property will appear here." title="No activity yet" />}
    </Card>
  );
}
