import { Area, CartesianGrid, ComposedChart, Legend, Line, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/common/EmptyState';
import { useReducedMotion } from '@/hooks/useReducedMotion';

import { CHART_COLORS } from '../../constants/dashboardConstants';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';
import { WidgetCard } from '../WidgetCard';
import { ChartFrame, ChartTooltip, renderLegendText } from './ChartParts';

const axisProps = {
  axisLine: false,
  tickLine: false,
  tick: { fill: CHART_COLORS.axis, fontSize: 12 },
};

export function RevenueChart({ data, periodTotal, rangeLabel, className }) {
  const prefersReducedMotion = useReducedMotion();
  const hasData = data.some((item) => item.revenue || item.billed);

  return (
    <WidgetCard
      action={
        <p className="text-right text-xs text-muted-foreground">
          <span className="block text-base font-semibold text-foreground">
            {formatCurrency(periodTotal)}
          </span>
          Collected {rangeLabel}
        </p>
      }
      className={className}
      description={`Monthly revenue · 6 months to ${data.at(-1).fullLabel}`}
      title="Revenue Overview"
    >
      {hasData ? (
        <ChartFrame label="Monthly revenue compared with rent billed">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" {...axisProps} />
            <YAxis tickFormatter={formatCompactCurrency} width={56} {...axisProps} />
            <Tooltip content={<ChartTooltip formatValue={formatCurrency} />} />
            <Legend formatter={renderLegendText} iconSize={8} iconType="circle" itemSorter={null} />
            <Area
              dataKey="revenue"
              fill={CHART_COLORS.primary}
              fillOpacity={0.12}
              animationDuration={500}
              isAnimationActive={!prefersReducedMotion}
              name="Revenue"
              stroke={CHART_COLORS.primary}
              strokeWidth={2}
              type="monotone"
            />
            <Line
              dataKey="billed"
              dot={false}
              animationDuration={500}
              isAnimationActive={!prefersReducedMotion}
              name="Rent billed"
              stroke={CHART_COLORS.billed}
              strokeDasharray="5 4"
              strokeWidth={2}
              type="monotone"
            />
          </ComposedChart>
        </ChartFrame>
      ) : (
        <EmptyState description="No rent was billed or collected in these months." title="No revenue data" />
      )}
    </WidgetCard>
  );
}
