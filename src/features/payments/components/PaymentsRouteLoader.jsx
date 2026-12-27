import { lazy, Suspense } from 'react';

import { LoadingState } from '@/components/common/LoadingState';

const load = (moduleName, exportName) =>
  lazy(() => import(`../pages/${moduleName}.jsx`).then((module) => ({ default: module[exportName] })));

const routes = {
  Dashboard: ['PaymentDashboardPage', 'PaymentDashboardPage'],
  Transactions: ['TransactionsPage', 'TransactionsPage'],
  AddPayment: ['AddPaymentPage', 'AddPaymentPage'],
  PaymentDetails: ['PaymentDetailsPage', 'PaymentDetailsPage'],
  EditPayment: ['EditPaymentPage', 'EditPaymentPage'],
  Receipts: ['ReceiptsPage', 'ReceiptsPage'],
  ReceiptDetails: ['ReceiptDetailsPage', 'ReceiptDetailsPage'],
  Deposits: ['SecurityDepositsPage', 'SecurityDepositsPage'],
  AddDeposit: ['AddSecurityDepositPage', 'AddSecurityDepositPage'],
  DepositDetails: ['SecurityDepositDetailsPage', 'SecurityDepositDetailsPage'],
  Refunds: ['RefundsPage', 'RefundsPage'],
  AddRefund: ['AddRefundPage', 'AddRefundPage'],
  RefundDetails: ['RefundDetailsPage', 'RefundDetailsPage'],
  Reports: ['PaymentReportsPage', 'PaymentReportsPage'],
  Settings: ['PaymentSettingsPage', 'PaymentSettingsPage'],
};

const components = Object.fromEntries(Object.entries(routes).map(([key, [file, name]]) => [key, load(file, name)]));
const Route = ({ component: Component }) => <Suspense fallback={<LoadingState columns={4} rows={6} />}><Component /></Suspense>;

export const PaymentDashboardRoute = () => <Route component={components.Dashboard} />;
export const TransactionsRoute = () => <Route component={components.Transactions} />;
export const AddPaymentRoute = () => <Route component={components.AddPayment} />;
export const PaymentDetailsRoute = () => <Route component={components.PaymentDetails} />;
export const EditPaymentRoute = () => <Route component={components.EditPayment} />;
export const ReceiptsRoute = () => <Route component={components.Receipts} />;
export const ReceiptDetailsRoute = () => <Route component={components.ReceiptDetails} />;
export const SecurityDepositsRoute = () => <Route component={components.Deposits} />;
export const AddSecurityDepositRoute = () => <Route component={components.AddDeposit} />;
export const SecurityDepositDetailsRoute = () => <Route component={components.DepositDetails} />;
export const RefundsRoute = () => <Route component={components.Refunds} />;
export const AddRefundRoute = () => <Route component={components.AddRefund} />;
export const RefundDetailsRoute = () => <Route component={components.RefundDetails} />;
export const PaymentReportsRoute = () => <Route component={components.Reports} />;
export const PaymentSettingsRoute = () => <Route component={components.Settings} />;
