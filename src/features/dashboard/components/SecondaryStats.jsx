import {
  AlarmClock,
  BookmarkCheck,
  DoorClosed,
  LogIn,
  LogOut,
  Percent,
  TrendingUp,
  Wallet,
} from 'lucide-react';

import { Card } from '@/components/ui/Card';

const icons = {
  occupancyRate: Percent,
  reservedBeds: BookmarkCheck,
  vacantRooms: DoorClosed,
  overduePayments: AlarmClock,
  checkIns: LogIn,
  checkOuts: LogOut,
  monthlyExpenses: Wallet,
  netOperatingIncome: TrendingUp,
};

export function SecondaryStats({ stats }) {
  return (
    <section aria-label="Operational summary">
      <Card className="overflow-hidden">
        {/* The 1px grid gap over a border-colored background draws the dividers. */}
        <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = icons[stat.id];

            return (
              <div className="min-w-0 bg-card p-4 transition-colors hover:bg-primary/[0.025]" key={stat.id}>
                <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
                  {stat.title}
                </dt>
                <dd className="mt-2 text-lg font-semibold tracking-tight">{stat.value}</dd>
                <dd className="text-xs text-muted-foreground">{stat.hint}</dd>
              </div>
            );
          })}
        </dl>
      </Card>
    </section>
  );
}
