import { IncomeExpenseChart } from './IncomeExpenseChart';
import { OccupancyChart } from './OccupancyChart';
import { PropertyPerformance } from './PropertyPerformance';
import { RevenueChart } from './RevenueChart';

export default function AnalyticsSection({ view }) {
  const periodLabel = `from ${view.range.label}`;

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <RevenueChart
        className="xl:col-span-2"
        data={view.monthlySeries}
        periodTotal={view.periodTotals.revenue}
        rangeLabel={periodLabel}
      />
      <OccupancyChart occupancy={view.occupancy} />
      <IncomeExpenseChart
        className="xl:col-span-2"
        data={view.monthlySeries}
        periodTotals={view.periodTotals}
        rangeLabel={periodLabel}
      />
      <PropertyPerformance properties={view.propertyPerformance} />
    </div>
  );
}
