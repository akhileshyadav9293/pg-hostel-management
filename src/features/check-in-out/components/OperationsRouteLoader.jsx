import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const load = (moduleName, exportName) =>
  lazy(() => import(`../pages/${moduleName}.jsx`).then((module) => ({ default: module[exportName] })));
const Dashboard = load('CheckInOutDashboard', 'CheckInOutDashboard');
const CheckIns = load('CheckInsPage', 'CheckInsPage');
const AddCheckIn = load('AddCheckInPage', 'AddCheckInPage');
const CheckInDetails = load('CheckInDetailsPage', 'CheckInDetailsPage');
const CheckOuts = load('CheckOutsPage', 'CheckOutsPage');
const AddCheckOut = load('AddCheckOutPage', 'AddCheckOutPage');
const CheckOutDetails = load('CheckOutDetailsPage', 'CheckOutDetailsPage');
const Inspections = load('InspectionsPage', 'InspectionsPage');
function Route({ component: Component }) {
  return <Suspense fallback={<LoadingState columns={4} rows={6} />}><Component /></Suspense>;
}
export const CheckInOutDashboardRoute = () => <Route component={Dashboard} />;
export const CheckInsRoute = () => <Route component={CheckIns} />;
export const AddCheckInRoute = () => <Route component={AddCheckIn} />;
export const CheckInDetailsRoute = () => <Route component={CheckInDetails} />;
export const CheckOutsRoute = () => <Route component={CheckOuts} />;
export const AddCheckOutRoute = () => <Route component={AddCheckOut} />;
export const CheckOutDetailsRoute = () => <Route component={CheckOutDetails} />;
export const InspectionsRoute = () => <Route component={Inspections} />;
