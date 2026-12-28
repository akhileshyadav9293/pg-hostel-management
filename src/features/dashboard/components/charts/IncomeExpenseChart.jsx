import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';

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

export function IncomeExpenseChart({ data, periodTotals, rangeLabel, className }) {
  const prefersReducedMotion = useReducedMotion();
  const hasData = data.some((item) => item.revenue || item.expenses);

  return (
    <WidgetCard
      action={
        <p className="text-right text-xs text-muted-foreground">
          <span className="block text-base font-semibold text-foreground">
            {formatCurrency(periodTotals.revenue - periodTotals.expenses)}
          </span>
          Net {rangeLabel}
        </p>
      }
      className={className}
      description={`Monthly income and expenses · 6 months to ${data.at(-1).fullLabel}`}
      title="Income vs Expenses"
    >
      {hasData ? (
        <ChartFrame label="Monthly income compared with expenses">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" {...axisProps} />
            <YAxis tickFormatter={formatCompactCurrency} width={56} {...axisProps} />
            <Tooltip
              content={<ChartTooltip formatValue={formatCurrency} />}
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.6 }}
            />
            <Legend formatter={renderLegendText} iconSize={8} iconType="circle" itemSorter={null} />
            <Bar
              dataKey="revenue"
              fill={CHART_COLORS.primary}
              animationDuration={450}
              isAnimationActive={!prefersReducedMotion}
              maxBarSize={28}
              name="Income"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="expenses"
              fill={CHART_COLORS.expense}
              animationDuration={450}
              isAnimationActive={!prefersReducedMotion}
              maxBarSize={28}
              name="Expenses"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartFrame>
      ) : (
        <EmptyState description="No income or expenses were recorded in these months." title="No financial data" />
      )}
    </WidgetCard>
  );
}
