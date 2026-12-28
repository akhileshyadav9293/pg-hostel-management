import { Building2, Eye, MapPin, Pencil, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

import { formatCurrency, formatNumber, formatPercent, fullAddress, occupancy } from '../utils/propertyUtils';
import { PropertyActions } from './PropertyActions';
import { PropertyStatusBadge } from './PropertyStatusBadge';

export function PropertyGrid({ properties }) {
  if (!properties.length) {
    return (
      <Card>
        <EmptyState description="Try changing your search or filters." title="No properties found" />
      </Card>
    );
  }

  return (
    <div className="ui-stagger grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
      {properties.map((property) => {
        const status = occupancy(property);
        return (
          <Card className="group overflow-hidden" key={property.id}>
            <div className="relative h-44 overflow-hidden bg-muted">
              <img
                alt={`${property.name} property`}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                src={property.coverImage || '/property-images/indore-pg.svg'}
              />
              <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                <PropertyStatusBadge status={property.status} />
                <span className="rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-medium text-white">
                  {property.type}
                </span>
              </div>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="line-clamp-1 text-base font-semibold">{property.name}</h2>
                  <span className="shrink-0 rounded bg-muted px-1.5 py-1 font-mono text-[10px] text-muted-foreground">
                    {property.code}
                  </span>
                </div>
                <p className="mt-1 flex gap-1.5 text-xs leading-5 text-muted-foreground">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" />
                  <span className="line-clamp-2">{fullAddress(property)}</span>
                </p>
              </div>

              <div className="grid grid-cols-3 divide-x divide-border rounded-lg bg-muted/50 py-3 text-center">
                {[
                  ['Buildings', property.buildingsCount],
                  ['Floors', property.floors],
                  ['Rooms', property.totalRooms],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-sm font-semibold">{formatNumber(value)}</p>
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Occupancy</span>
                  <span className="font-semibold">{formatPercent(status.rate)}</span>
                </div>
                <div
                  aria-label={`${property.name} occupancy`}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(status.rate)}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${status.rate}%` }} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <UsersRound className="size-3" />
                    {status.occupiedBeds} occupied
                  </span>
                  <span>{status.availableBeds} available of {status.totalBeds}</span>
                </div>
              </div>

              <div className="flex items-end justify-between gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-[11px] text-muted-foreground">Monthly rent from</p>
                  <p className="text-lg font-semibold">{formatCurrency(property.defaultRent)}</p>
                </div>
                <Building2 className="size-8 text-primary/30" />
              </div>
              <div className="flex items-center gap-2 border-t border-border pt-4">
                <Button asChild className="flex-1" size="sm">
                  <Link to={`/properties/${property.id}`}>
                    <Eye /> View Details
                  </Link>
                </Button>
                <Button aria-label={`Edit ${property.name}`} asChild size="icon" variant="secondary">
                  <Link to={`/properties/${property.id}/edit`}>
                    <Pencil />
                  </Link>
                </Button>
                <PropertyActions iconOnly property={property} />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
