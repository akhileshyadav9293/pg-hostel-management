import { Navigate } from 'react-router-dom';

import { navigationItems } from '@/constants/navigation';
import { DashboardError, DashboardRoute } from '@/features/dashboard';
import {
  AddPropertyPage,
  EditPropertyPage,
  PropertiesPage,
  PropertyDetailsPage,
} from '@/features/properties';
import {
  BedDetailsRoute,
  BedFormRoute,
  BedsRoute,
  BuildingDetailsRoute,
  BuildingFormRoute,
  BuildingsRoute,
  FloorsRoute,
  RoomDetailsRoute,
  RoomFormRoute,
  RoomsBedsDashboardRoute,
  RoomsRoute,
} from '@/features/rooms';
import {
  AddResidentRoute,
  EditResidentRoute,
  ResidentDetailsRoute,
  ResidentsRoute,
} from '@/features/residents';
import {
  AddBookingRoute,
  BookingCalendarRoute,
  BookingDetailsRoute,
  BookingsDashboardRoute,
  BookingsListRoute,
  EditBookingRoute,
  WaitlistRoute,
} from '@/features/bookings';
import {
  AddCheckInRoute,
  AddCheckOutRoute,
  CheckInDetailsRoute,
  CheckInOutDashboardRoute,
  CheckInsRoute,
  CheckOutDetailsRoute,
  CheckOutsRoute,
  InspectionsRoute,
} from '@/features/check-in-out';
import {
  AdditionalChargesRoute,
  BillingDashboardRoute,
  BillingSettingsRoute,
  InvoiceCreateRoute,
  InvoiceDetailsRoute,
  InvoiceEditRoute,
  InvoiceListRoute,
  LateFeesRoute,
  OutstandingDuesRoute,
  RecurringChargesRoute,
  RentGenerationRoute,
  RentManagementRoute,
} from '@/features/billing';
import {
  AddPaymentRoute,
  AddRefundRoute,
  AddSecurityDepositRoute,
  EditPaymentRoute,
  PaymentDashboardRoute,
  PaymentDetailsRoute,
  PaymentReportsRoute,
  PaymentSettingsRoute,
  ReceiptDetailsRoute,
  ReceiptsRoute,
  RefundDetailsRoute,
  RefundsRoute,
  SecurityDepositDetailsRoute,
  SecurityDepositsRoute,
  TransactionsRoute,
} from '@/features/payments';
import { ProtectedLayout } from '@/layouts/ProtectedLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage } from '@/pages/LoginPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import {
  ResidentPaymentsRoute,
  ResidentPortalRoute,
} from '@/features/resident-portal';

const moduleRoutes = navigationItems
  .filter((item) => !['/', '/resident-portal', '/resident-portal/payments', '/properties', '/rooms-beds', '/residents', '/bookings', '/check-in-out', '/billing', '/payments'].includes(item.path))
  .map((item) => ({
    path: item.path.replace(/^\//, ''),
    element: <PlaceholderPage title={item.title} />,
  }));

export const routes = [
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <ProtectedLayout />,
    children: [
      { index: true, element: <DashboardRoute />, errorElement: <DashboardError /> },
      {
        path: 'resident-portal',
        children: [
          { index: true, element: <ResidentPortalRoute /> },
          { path: 'payments', element: <ResidentPaymentsRoute /> },
        ],
      },
      {
        path: 'properties',
        children: [
          { index: true, element: <PropertiesPage /> },
          { path: 'add', element: <AddPropertyPage /> },
          { path: ':propertyId', element: <PropertyDetailsPage /> },
          { path: ':propertyId/edit', element: <EditPropertyPage /> },
        ],
      },
      {
        path: 'rooms-beds',
        children: [
          { index: true, element: <RoomsBedsDashboardRoute /> },
          { path: 'buildings', element: <BuildingsRoute /> },
          { path: 'buildings/add', element: <BuildingFormRoute /> },
          { path: 'buildings/:buildingId', element: <BuildingDetailsRoute /> },
          { path: 'buildings/:buildingId/edit', element: <BuildingFormRoute /> },
          { path: 'floors', element: <FloorsRoute /> },
          { path: 'rooms', element: <RoomsRoute /> },
          { path: 'rooms/add', element: <RoomFormRoute /> },
          { path: 'rooms/:roomId', element: <RoomDetailsRoute /> },
          { path: 'rooms/:roomId/edit', element: <RoomFormRoute /> },
          { path: 'beds', element: <BedsRoute /> },
          { path: 'beds/add', element: <BedFormRoute /> },
          { path: 'beds/:bedId', element: <BedDetailsRoute /> },
          { path: 'beds/:bedId/edit', element: <BedFormRoute /> },
        ],
      },
      {
        path: 'residents',
        children: [
          { index: true, element: <ResidentsRoute /> },
          { path: 'add', element: <AddResidentRoute /> },
          { path: ':residentId', element: <ResidentDetailsRoute /> },
          { path: ':residentId/edit', element: <EditResidentRoute /> },
        ],
      },
      {
        path: 'bookings',
        children: [
          { index: true, element: <BookingsDashboardRoute /> },
          { path: 'list', element: <BookingsListRoute /> },
          { path: 'add', element: <AddBookingRoute /> },
          { path: 'calendar', element: <BookingCalendarRoute /> },
          { path: 'waitlist', element: <WaitlistRoute /> },
          { path: ':bookingId', element: <BookingDetailsRoute /> },
          { path: ':bookingId/edit', element: <EditBookingRoute /> },
        ],
      },
      {
        path: 'check-in-out',
        children: [
          { index: true, element: <CheckInOutDashboardRoute /> },
          { path: 'check-ins', element: <CheckInsRoute /> },
          { path: 'check-in/add', element: <AddCheckInRoute /> },
          { path: 'check-in/:id', element: <CheckInDetailsRoute /> },
          { path: 'check-outs', element: <CheckOutsRoute /> },
          { path: 'check-out/add', element: <AddCheckOutRoute /> },
          { path: 'check-out/:id', element: <CheckOutDetailsRoute /> },
          { path: 'inspections', element: <InspectionsRoute /> },
        ],
      },
      {
        path: 'billing',
        children: [
          { index: true, element: <BillingDashboardRoute /> },
          { path: 'invoices', element: <InvoiceListRoute /> },
          { path: 'invoices/add', element: <InvoiceCreateRoute /> },
          { path: 'invoices/:invoiceId', element: <InvoiceDetailsRoute /> },
          { path: 'invoices/:invoiceId/edit', element: <InvoiceEditRoute /> },
          { path: 'rent', element: <RentManagementRoute /> },
          { path: 'rent/generate', element: <RentGenerationRoute /> },
          { path: 'recurring-charges', element: <RecurringChargesRoute /> },
          { path: 'additional-charges', element: <AdditionalChargesRoute /> },
          { path: 'late-fees', element: <LateFeesRoute /> },
          { path: 'outstanding', element: <OutstandingDuesRoute /> },
          { path: 'settings', element: <BillingSettingsRoute /> },
        ],
      },
      {
        path: 'payments',
        children: [
          { index: true, element: <PaymentDashboardRoute /> },
          { path: 'transactions', element: <TransactionsRoute /> },
          { path: 'add', element: <AddPaymentRoute /> },
          { path: ':paymentId', element: <PaymentDetailsRoute /> },
          { path: ':paymentId/edit', element: <EditPaymentRoute /> },
          { path: 'receipts', element: <ReceiptsRoute /> },
          { path: 'receipts/:receiptId', element: <ReceiptDetailsRoute /> },
          { path: 'security-deposits', element: <SecurityDepositsRoute /> },
          { path: 'security-deposits/add', element: <AddSecurityDepositRoute /> },
          { path: 'security-deposits/:depositId', element: <SecurityDepositDetailsRoute /> },
          { path: 'refunds', element: <RefundsRoute /> },
          { path: 'refunds/add', element: <AddRefundRoute /> },
          { path: 'refunds/:refundId', element: <RefundDetailsRoute /> },
          { path: 'reports', element: <PaymentReportsRoute /> },
          { path: 'settings', element: <PaymentSettingsRoute /> },
        ],
      },
      ...moduleRoutes,
      { path: '404', element: <NotFoundPage /> },
      { path: '*', element: <Navigate replace to="/404" /> },
    ],
  },
];
