import { ArrowLeft, MapPin, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';

import { PropertyActions } from './PropertyActions';
import { PropertyStatusBadge } from './PropertyStatusBadge';

export function PropertyDetailsHeader({ property, onDeleted }) {
  return (
    <header className="space-y-5">
      <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary" to="/properties">
        <ArrowLeft className="size-4" /> Back to Properties
      </Link>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{property.name}</h1>
            <PropertyStatusBadge status={property.status} />
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              {property.type}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-mono text-xs">{property.code}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" />
              {[property.city, property.state].filter(Boolean).join(', ') || 'Location not set'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary">
            <Link to={`/properties/${property.id}/edit`}><Pencil /> Edit Property</Link>
          </Button>
          <PropertyActions afterDelete={onDeleted} property={property} />
        </div>
      </div>
    </header>
  );
}
