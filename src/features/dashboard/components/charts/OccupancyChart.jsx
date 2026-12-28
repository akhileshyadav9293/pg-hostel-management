import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { EmptyState } from '@/components/common/EmptyState';
import { useReducedMotion } from '@/hooks/useReducedMotion';

import { formatNumber, formatPercent } from '../../utils/formatters';
import { WidgetCard } from '../WidgetCard';
import { ChartTooltip } from './ChartParts';

export function OccupancyChart({ occupancy, className }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <WidgetCard
      className={className}
      description="Bed status at the end of the selected period"
      title="Occupancy Overview"
    >
      {occupancy.total ? (
        <>
          <div aria-label="Occupied, reserved and available beds" className="relative h-52" role="group">
            <ResponsiveContainer height="100%" initialDimension={{ width: 280, height: 208 }} width="100%">
              <PieChart>
                <Pie
                  data={occupancy.segments}
                  dataKey="value"
                  innerRadius={66}
                  animationDuration={500}
                  isAnimationActive={!prefersReducedMotion}
                  nameKey="name"
                  outerRadius={92}
                  paddingAngle={2}
                  stroke="none"
                />
                <Tooltip
                  content={<ChartTooltip formatValue={formatNumber} />}
                  wrapperStyle={{ zIndex: 10 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold">{formatPercent(occupancy.rate)}</span>
              <span className="text-xs text-muted-foreground">Occupancy</span>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {occupancy.segments.map((segment) => (
              <li className="flex items-center gap-2" key={segment.name}>
                <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: segment.fill }} />
                <span className="text-muted-foreground">{segment.name} beds</span>
                <span className="ml-auto font-medium">{formatNumber(segment.value)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between border-t border-border pt-2">
              <span className="text-muted-foreground">Total beds</span>
              <span className="font-semibold">{formatNumber(occupancy.total)}</span>
            </li>
          </ul>
        </>
      ) : (
        <EmptyState description="No property was open on this date." title="No beds to show" />
      )}
    </WidgetCard>
  );
}
