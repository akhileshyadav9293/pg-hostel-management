import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const ResidentPortalPage = lazy(() =>
  import('../pages/ResidentPortalPage.jsx').then((module) => ({
    default: module.ResidentPortalPage,
  })),
);
const ResidentPaymentsPage = lazy(() =>
  import('../pages/ResidentPortalPage.jsx').then((module) => ({
    default: module.ResidentPaymentsPage,
  })),
);

function Route({ component: Component }) {
  return (
    <Suspense fallback={<LoadingState columns={3} rows={4} />}>
      <Component />
    </Suspense>
  );
}

export const ResidentPortalRoute = () => <Route component={ResidentPortalPage} />;
export const ResidentPaymentsRoute = () => <Route component={ResidentPaymentsPage} />;
