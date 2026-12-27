import { formatDistanceToNow, parseISO } from 'date-fns';

import { formatCurrency, formatNumber, formatPercent } from '@/features/dashboard/utils/formatters';

export { formatCurrency, formatNumber, formatPercent };

export function occupancy(property) {
  const totalBeds = Number(property.totalBeds) || 0;
  const occupiedBeds = Number(property.occupiedBeds) || 0;
  return {
    totalBeds,
    occupiedBeds,
    availableBeds: Math.max(0, totalBeds - occupiedBeds),
    rate: totalBeds ? (occupiedBeds / totalBeds) * 100 : 0,
  };
}

export function summarizeProperties(properties) {
  const active = properties.filter((property) => property.status === 'Active').length;
  const summary = properties.reduce(
    (totals, property) => {
      const status = occupancy(property);
      totals.buildings += Number(property.buildingsCount) || 0;
      totals.rooms += Number(property.totalRooms) || 0;
      totals.beds += status.totalBeds;
      totals.occupied += status.occupiedBeds;
      totals.available += status.availableBeds;
      return totals;
    },
    { buildings: 0, rooms: 0, beds: 0, occupied: 0, available: 0 },
  );

  return {
    total: properties.length,
    active,
    inactive: properties.filter((property) => property.status === 'Inactive').length,
    ...summary,
    averageOccupancy: properties.length
      ? properties.reduce((sum, property) => sum + occupancy(property).rate, 0) / properties.length
      : 0,
  };
}

export function fullAddress(property) {
  return [
    property.addressLine1,
    property.addressLine2,
    property.city,
    property.state,
    property.pinCode,
    property.country,
  ]
    .filter(Boolean)
    .join(', ');
}

export function relativeDate(value) {
  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function slug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
