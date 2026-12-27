import { Eye, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/tables/DataTable';

import { formatNumber, formatPercent, occupancy } from '../utils/propertyUtils';
import { PropertyActions } from './PropertyActions';
import { PropertyStatusBadge } from './PropertyStatusBadge';

export const propertyColumns = [
  {
    key: 'image',
    header: 'Image',
    render: (_, property) => (
      <img
        alt=""
        className="size-11 rounded-lg object-cover"
        src={property.coverImage || '/property-images/indore-pg.svg'}
      />
    ),
  },
  {
    key: 'name',
    header: 'Property Name',
    render: (value, property) => (
      <Link className="min-w-40 font-medium hover:text-primary" to={`/properties/${property.id}`}>{value}</Link>
    ),
  },
  { key: 'code', header: 'Property Code', render: (value) => <span className="font-mono text-xs">{value}</span> },
  { key: 'type', header: 'Property Type' },
  { key: 'city', header: 'City' },
  { key: 'buildingsCount', header: 'Buildings', render: formatNumber },
  { key: 'totalRooms', header: 'Rooms', render: formatNumber },
  { key: 'totalBeds', header: 'Beds', render: formatNumber },
  {
    key: 'occupancy',
    header: 'Occupancy',
    render: (_, property) => {
      const status = occupancy(property);
      return (
        <div className="min-w-32">
          <div className="flex justify-between gap-2 text-xs">
            <span>{status.occupiedBeds}/{status.totalBeds}</span>
            <span className="font-medium">{formatPercent(status.rate)}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${status.rate}%` }} />
          </div>
        </div>
      );
    },
  },
  { key: 'status', header: 'Status', render: (value) => <PropertyStatusBadge status={value} /> },
  {
    key: 'actions',
    header: 'Actions',
    render: (_, property) => (
      <div className="flex items-center gap-1">
        <Button aria-label={`View ${property.name}`} asChild size="icon" variant="ghost">
          <Link to={`/properties/${property.id}`}><Eye /></Link>
        </Button>
        <Button aria-label={`Edit ${property.name}`} asChild size="icon" variant="ghost">
          <Link to={`/properties/${property.id}/edit`}><Pencil /></Link>
        </Button>
        <PropertyActions iconOnly property={property} />
      </div>
    ),
  },
];

export function PropertyTable({ properties, pagination }) {
  return (
    <DataTable
      caption="Property directory"
      columns={propertyColumns}
      data={properties}
      emptyState={{
        title: 'No properties found',
        description: 'Try changing your search or filters.',
      }}
      getRowId={(property) => property.id}
      pagination={pagination}
    />
  );
}
