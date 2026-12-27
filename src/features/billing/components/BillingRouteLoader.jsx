import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const load = (moduleName, exportName) =>
  lazy(() => import(`../pages/${moduleName}.jsx`).then((module) => ({ default: module[exportName] })));

const Dashboard = load('BillingDashboardPage', 'BillingDashboardPage');
const Invoices = load('InvoiceListPage', 'InvoiceListPage');
const CreateInvoice = load('InvoiceCreatePage', 'InvoiceCreatePage');
const InvoiceDetails = load('InvoiceDetailsPage', 'InvoiceDetailsPage');
const EditInvoice = load('InvoiceEditPage', 'InvoiceEditPage');
const Rent = load('RentManagementPage', 'RentManagementPage');
const RentGeneration = load('RentGenerationPage', 'RentGenerationPage');
const Recurring = load('RecurringChargesPage', 'RecurringChargesPage');
const Additional = load('AdditionalChargesPage', 'AdditionalChargesPage');
const LateFees = load('LateFeesPage', 'LateFeesPage');
const Outstanding = load('OutstandingDuesPage', 'OutstandingDuesPage');
const Settings = load('BillingSettingsPage', 'BillingSettingsPage');

function Route({ component: Component }) {
  return <Suspense fallback={<LoadingState columns={4} rows={6} />}><Component /></Suspense>;
}

export const BillingDashboardRoute = () => <Route component={Dashboard} />;
export const InvoiceListRoute = () => <Route component={Invoices} />;
export const InvoiceCreateRoute = () => <Route component={CreateInvoice} />;
export const InvoiceDetailsRoute = () => <Route component={InvoiceDetails} />;
export const InvoiceEditRoute = () => <Route component={EditInvoice} />;
export const RentManagementRoute = () => <Route component={Rent} />;
export const RentGenerationRoute = () => <Route component={RentGeneration} />;
export const RecurringChargesRoute = () => <Route component={Recurring} />;
export const AdditionalChargesRoute = () => <Route component={Additional} />;
export const LateFeesRoute = () => <Route component={LateFees} />;
export const OutstandingDuesRoute = () => <Route component={Outstanding} />;
export const BillingSettingsRoute = () => <Route component={Settings} />;
