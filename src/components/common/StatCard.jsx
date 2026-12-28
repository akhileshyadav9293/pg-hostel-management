import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const trendIcons = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };

const toneStyles = {
  positive: 'text-emerald-600 dark:text-emerald-400',
  negative: 'text-destructive dark:text-red-400',
  neutral: 'text-muted-foreground',
};

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendDirection = 'up',
  trendTone,
  visual,
  description,
  className,
}) {
  const TrendIcon = trendIcons[trendDirection] ?? ArrowUpRight;
  const tone = trendTone ?? (trendDirection === 'down' ? 'negative' : 'positive');

  return (
    <Card className={cn('ui-card-hover p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
        </div>
        {Icon ? (
          <span className="rounded-xl bg-primary/10 p-2.5 text-primary ring-1 ring-primary/10 transition-colors hover:bg-primary/15">
            <Icon className="size-5" />
          </span>
        ) : null}
      </div>
      {(trend || description || visual) && (
        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            {trend ? (
              <span className={cn('inline-flex items-center font-medium', toneStyles[tone])}>
                <TrendIcon aria-hidden="true" className="mr-1 size-3.5" />
                {trendDirection !== 'flat' ? (
                  <span className="sr-only">{trendDirection === 'down' ? 'Down' : 'Up'} </span>
                ) : null}
                {trend}
              </span>
            ) : null}
            {description ? <span className="text-muted-foreground">{description}</span> : null}
          </div>
          {visual}
        </div>
      )}
    </Card>
  );
}
