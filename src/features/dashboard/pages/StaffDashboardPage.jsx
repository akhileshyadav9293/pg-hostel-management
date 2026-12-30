import { PageHeader } from '@/components/common/PageHeader';

import { PrimaryStats } from '../components/PrimaryStats';
import { SecondaryStats } from '../components/SecondaryStats';
import { RecentBookings } from '../components/tables/RecentBookings';
import { RecentCheckIns, UpcomingCheckOuts } from '../components/tables/ResidentMovements';
import {
  RecentComplaints,
  SystemNotifications,
} from '../components/widgets/ActivityWidgets';
import { useDashboardData } from '../hooks/useDashboardData';

const restrictedPrimaryStats = new Set(['monthlyRevenue', 'pendingRent']);
const restrictedSecondaryStats = new Set([
  'overduePayments',
  'monthlyExpenses',
  'netOperatingIncome',
]);

export function StaffDashboardPage() {
  const view = useDashboardData();
  const primaryStats = view.primaryStats.filter(
    (stat) => !restrictedPrimaryStats.has(stat.id),
  );
  const secondaryStats = view.secondaryStats.filter(
    (stat) => !restrictedSecondaryStats.has(stat.id),
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <PageHeader
        description="Your daily resident and property operations at a glance."
        title="Operations dashboard"
      />
      <PrimaryStats stats={primaryStats} />
      <SecondaryStats stats={secondaryStats} />
      <div className="grid gap-6 xl:grid-cols-2">
        <RecentBookings bookings={view.bookings} />
        <RecentComplaints complaints={view.complaints} now={view.generatedAt} />
        <RecentCheckIns checkIns={view.checkIns} />
        <UpcomingCheckOuts checkOuts={view.checkOuts} />
        <SystemNotifications notifications={view.notifications} now={view.generatedAt} />
      </div>
    </div>
  );
}
