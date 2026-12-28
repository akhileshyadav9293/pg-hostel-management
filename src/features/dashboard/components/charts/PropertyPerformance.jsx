import { EmptyState } from '@/components/common/EmptyState';

import { formatPercent } from '../../utils/formatters';
import { WidgetCard } from '../WidgetCard';

export function PropertyPerformance({ properties, className }) {
  return (
    <WidgetCard className={className} description="Ranked by occupancy" title="Property Performance">
      {properties.length ? (
        <ul className="divide-y divide-border">
          {properties.map((property) => (
            <li className="py-4 first:pt-0 last:pb-0" key={property.id}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium">{property.name}</p>
                <p className="text-sm font-semibold">{formatPercent(property.occupancy)}</p>
              </div>
              <div
                aria-label={`${property.name} occupancy`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.round(property.occupancy)}
                className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
                role="progressbar"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                  style={{ width: `${property.occupancy}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {property.occupiedBeds} of {property.totalBeds} beds occupied · {property.city}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState description="No property was open on this date." title="No properties" />
      )}
    </WidgetCard>
  );
}
