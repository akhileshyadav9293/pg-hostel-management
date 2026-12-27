import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const load = (moduleName, exportName) =>
  lazy(() => import(`../pages/${moduleName}.jsx`).then((module) => ({ default: module[exportName] })));

const Dashboard = load('BookingsDashboard', 'BookingsDashboard');
const ListPage = load('BookingsListPage', 'BookingsListPage');
const AddPage = load('AddBookingPage', 'AddBookingPage');
const EditPage = load('EditBookingPage', 'EditBookingPage');
const DetailsPage = load('BookingDetailsPage', 'BookingDetailsPage');
const CalendarPage = load('BookingCalendarPage', 'BookingCalendarPage');
const WaitlistPage = load('WaitlistPage', 'WaitlistPage');

function Route({ component: Component }) {
  return <Suspense fallback={<LoadingState columns={4} rows={6} />}><Component /></Suspense>;
}

export const BookingsDashboardRoute = () => <Route component={Dashboard} />;
export const BookingsListRoute = () => <Route component={ListPage} />;
export const AddBookingRoute = () => <Route component={AddPage} />;
export const EditBookingRoute = () => <Route component={EditPage} />;
export const BookingDetailsRoute = () => <Route component={DetailsPage} />;
export const BookingCalendarRoute = () => <Route component={CalendarPage} />;
export const WaitlistRoute = () => <Route component={WaitlistPage} />;
