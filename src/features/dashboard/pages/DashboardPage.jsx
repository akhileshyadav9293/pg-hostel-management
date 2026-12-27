import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';
import { cn } from '@/utils/cn';

import { DashboardHeader } from '../components/DashboardHeader';
import { PrimaryStats } from '../components/PrimaryStats';
import { SecondaryStats } from '../components/SecondaryStats';
import { PendingRent } from '../components/tables/PendingRent';
import { RecentBookings } from '../components/tables/RecentBookings';
import { RecentPayments } from '../components/tables/RecentPayments';
import { RecentCheckIns, UpcomingCheckOuts } from '../components/tables/ResidentMovements';
import {
  AgreementExpiry,
  RecentActivities,
  RecentComplaints,
  SystemNotifications,
} from '../components/widgets/ActivityWidgets';
import { QuickActions } from '../components/widgets/QuickActions';
import { useDashboardData } from '../hooks/useDashboardData';
import { useDashboardStore } from '../store/useDashboardStore';

// Recharts is large, so the analytics load after the rest of the page.
const AnalyticsSection = lazy(() => import('../components/charts/AnalyticsSection'));

export function DashboardPage() {
  const view = useDashboardData();
  const isRefreshing = useDashboardStore((state) => state.isRefreshing);
  const today = useDashboardStore((state) => state.dataset.referenceDate);

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <DashboardHeader view={view} />

      <div aria-busy={isRefreshing} className={cn('space-y-6', isRefreshing && 'opacity-60')}>
        <PrimaryStats stats={view.primaryStats} />
        <SecondaryStats stats={view.secondaryStats} />
        <QuickActions />

        <Suspense fallback={<LoadingState columns={3} />}>
          <AnalyticsSection view={view} />
        </Suspense>

        <RecentBookings bookings={view.bookings} />

        <div className="grid gap-6 2xl:grid-cols-2">
          <RecentCheckIns checkIns={view.checkIns} />
          <UpcomingCheckOuts checkOuts={view.checkOuts} />
        </div>

        <RecentPayments payments={view.payments} />
        <PendingRent asOf={view.range.end} invoices={view.pendingRent} />

        <div className="grid gap-6 lg:grid-cols-2">
          <RecentActivities activities={view.activities} now={view.generatedAt} />
          <RecentComplaints complaints={view.complaints} now={view.generatedAt} />
          <AgreementExpiry agreements={view.agreementExpiries} today={today} />
          <SystemNotifications notifications={view.notifications} now={view.generatedAt} />
        </div>
      </div>
    </div>
  );
}
