import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const load = (moduleName, exportName) =>
  lazy(() => import(`../pages/${moduleName}.jsx`).then((module) => ({ default: module[exportName] })));

const components = {
  Dashboard: load('RoomsBedsDashboard', 'RoomsBedsDashboard'),
  Buildings: load('BuildingsPage', 'BuildingsPage'),
  BuildingForm: load('BuildingFormPage', 'BuildingFormPage'),
  BuildingDetails: load('BuildingDetailsPage', 'BuildingDetailsPage'),
  Floors: load('FloorsPage', 'FloorsPage'),
  Rooms: load('RoomsPage', 'RoomsPage'),
  RoomForm: load('RoomFormPage', 'RoomFormPage'),
  RoomDetails: load('RoomDetailsPage', 'RoomDetailsPage'),
  Beds: load('BedsPage', 'BedsPage'),
  BedForm: load('BedFormPage', 'BedFormPage'),
  BedDetails: load('BedDetailsPage', 'BedDetailsPage'),
};

function Route({ component: Component }) {
  return <Suspense fallback={<LoadingState columns={4} rows={6} />}><Component /></Suspense>;
}

export const RoomsBedsDashboardRoute = () => <Route component={components.Dashboard} />;
export const BuildingsRoute = () => <Route component={components.Buildings} />;
export const BuildingFormRoute = () => <Route component={components.BuildingForm} />;
export const BuildingDetailsRoute = () => <Route component={components.BuildingDetails} />;
export const FloorsRoute = () => <Route component={components.Floors} />;
export const RoomsRoute = () => <Route component={components.Rooms} />;
export const RoomFormRoute = () => <Route component={components.RoomForm} />;
export const RoomDetailsRoute = () => <Route component={components.RoomDetails} />;
export const BedsRoute = () => <Route component={components.Beds} />;
export const BedFormRoute = () => <Route component={components.BedForm} />;
export const BedDetailsRoute = () => <Route component={components.BedDetails} />;
