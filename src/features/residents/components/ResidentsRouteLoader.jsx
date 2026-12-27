import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const load = (moduleName, exportName) =>
  lazy(() => import(`../pages/${moduleName}.jsx`).then((module) => ({ default: module[exportName] })));

const ResidentsPage = load('ResidentsPage', 'ResidentsPage');
const AddResidentPage = load('AddResidentPage', 'AddResidentPage');
const EditResidentPage = load('EditResidentPage', 'EditResidentPage');
const ResidentDetailsPage = load('ResidentDetailsPage', 'ResidentDetailsPage');

const Route = ({ component: Component }) => <Suspense fallback={<LoadingState columns={4} rows={6} />}><Component /></Suspense>;

export const ResidentsRoute = () => <Route component={ResidentsPage} />;
export const AddResidentRoute = () => <Route component={AddResidentPage} />;
export const EditResidentRoute = () => <Route component={EditResidentPage} />;
export const ResidentDetailsRoute = () => <Route component={ResidentDetailsPage} />;
