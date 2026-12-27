import { Navigate } from 'react-router-dom';

import { navigationItems } from '@/constants/navigation';
import { DashboardError, DashboardRoute } from '@/features/dashboard';
import {
  AddPropertyPage,
  EditPropertyPage,
  PropertiesPage,
  PropertyDetailsPage,
} from '@/features/properties';
import { ProtectedLayout } from '@/layouts/ProtectedLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

const moduleRoutes = navigationItems
  .filter((item) => item.path !== '/' && item.path !== '/properties')
  .map((item) => ({
    path: item.path.replace(/^\//, ''),
    element: <PlaceholderPage title={item.title} />,
  }));

export const routes = [
  {
    path: '/',
    element: <ProtectedLayout />,
    children: [
      { index: true, element: <DashboardRoute />, errorElement: <DashboardError /> },
      {
        path: 'properties',
        children: [
          { index: true, element: <PropertiesPage /> },
          { path: 'add', element: <AddPropertyPage /> },
          { path: ':propertyId', element: <PropertyDetailsPage /> },
          { path: ':propertyId/edit', element: <EditPropertyPage /> },
        ],
      },
      ...moduleRoutes,
      { path: '404', element: <NotFoundPage /> },
      { path: '*', element: <Navigate replace to="/404" /> },
    ],
  },
];
