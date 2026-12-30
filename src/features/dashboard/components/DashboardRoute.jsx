import { TriangleAlert } from 'lucide-react';
import { lazy, Suspense } from 'react';

import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Card } from '@/components/ui/Card';
import { getCurrentRoleId } from '@/constants/roleAccess';

// Loaded on demand so the charting library stays out of the initial bundle.
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);
const StaffDashboardPage = lazy(() =>
  import('../pages/StaffDashboardPage').then((module) => ({
    default: module.StaffDashboardPage,
  })),
);

export function DashboardRoute() {
  const Dashboard = getCurrentRoleId() === 'staff' ? StaffDashboardPage : DashboardPage;

  return (
    <Suspense fallback={<LoadingState rows={6} />}>
      <Dashboard />
    </Suspense>
  );
}

export function DashboardError() {
  return (
    <Card role="alert">
      <EmptyState
        actionLabel="Reload page"
        description="Something went wrong while showing the dashboard."
        icon={TriangleAlert}
        onAction={() => window.location.reload()}
        title="Dashboard unavailable"
      />
    </Card>
  );
}
