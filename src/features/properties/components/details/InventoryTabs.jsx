import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { formatDate } from '@/utils/date';

import { formatCurrency, formatNumber } from '../../utils/propertyUtils';

export function BuildingsTab({ property }) {
  const rows = property.buildings ?? [];
  const columns = [
    { key: 'name', header: 'Building Name', render: (value) => <span className="font-medium">{value}</span> },
    { key: 'floors', header: 'Floors', render: formatNumber },
    { key: 'totalRooms', header: 'Total Rooms', render: formatNumber },
    { key: 'totalBeds', header: 'Total Beds', render: formatNumber },
    { key: 'occupiedBeds', header: 'Occupied Beds', render: formatNumber },
    { key: 'available', header: 'Available Beds', render: (_, row) => formatNumber(row.totalBeds - row.occupiedBeds) },
    { key: 'status', header: 'Building Status', render: (value) => <StatusBadge status={value} /> },
  ];
  return <DataTable caption="Buildings" columns={columns} data={rows} emptyState={{ title: 'No buildings', description: 'This property has not received building records yet.' }} getRowId={(row) => row.id} />;
}

export function RoomsBedsTab({ property }) {
  const columns = [
    { key: 'number', header: 'Room Number', render: (value) => <span className="font-medium">{value}</span> },
    { key: 'building', header: 'Building' },
    { key: 'floor', header: 'Floor' },
    { key: 'category', header: 'Room Category' },
    { key: 'totalBeds', header: 'Total Beds' },
    { key: 'occupiedBeds', header: 'Occupied Beds' },
    { key: 'availableBeds', header: 'Available Beds' },
    { key: 'status', header: 'Room Status', render: (value) => <StatusBadge status={value === 'Available' ? 'Active' : value === 'Partially Occupied' ? 'Pending' : 'Overdue'} /> },
  ];
  return <DataTable caption="Rooms and beds" columns={columns} data={property.rooms ?? []} emptyState={{ title: 'No rooms recorded', description: 'Room inventory will appear here in the Rooms & Beds module.' }} getRowId={(row) => row.id} />;
}

export function ResidentsTab({ property }) {
  const columns = [
    { key: 'name', header: 'Resident Name', render: (value) => <span className="font-medium">{value}</span> },
    { key: 'roomNumber', header: 'Room Number' },
    { key: 'bedNumber', header: 'Bed Number', render: (value) => `Bed ${value}` },
    { key: 'contact', header: 'Contact Number' },
    { key: 'checkInDate', header: 'Check-in Date', render: formatDate },
    { key: 'monthlyRent', header: 'Monthly Rent', render: formatCurrency },
    { key: 'status', header: 'Resident Status', render: (value) => <StatusBadge status={value} /> },
  ];
  return <DataTable caption="Residents" columns={columns} data={property.residents ?? []} emptyState={{ title: 'No residents', description: 'No resident is currently assigned to this property.' }} getRowId={(row) => row.id} />;
}
