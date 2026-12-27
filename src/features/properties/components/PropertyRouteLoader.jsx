import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const PropertiesPage = lazy(() =>
  import('../pages/PropertiesPage').then((module) => ({ default: module.PropertiesPage })),
);
const AddPropertyPage = lazy(() =>
  import('../pages/AddPropertyPage').then((module) => ({ default: module.AddPropertyPage })),
);
const EditPropertyPage = lazy(() =>
  import('../pages/EditPropertyPage').then((module) => ({ default: module.EditPropertyPage })),
);
const PropertyDetailsPage = lazy(() =>
  import('../pages/PropertyDetailsPage').then((module) => ({ default: module.PropertyDetailsPage })),
);

function RouteFallback() {
  return <LoadingState columns={4} rows={6} />;
}

export const PropertiesRoute = () => (
  <Suspense fallback={<RouteFallback />}><PropertiesPage /></Suspense>
);
export const AddPropertyRoute = () => (
  <Suspense fallback={<RouteFallback />}><AddPropertyPage /></Suspense>
);
export const EditPropertyRoute = () => (
  <Suspense fallback={<RouteFallback />}><EditPropertyPage /></Suspense>
);
export const PropertyDetailsRoute = () => (
  <Suspense fallback={<RouteFallback />}><PropertyDetailsPage /></Suspense>
);
