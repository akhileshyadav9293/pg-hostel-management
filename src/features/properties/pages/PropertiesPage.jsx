import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Button } from '@/components/ui/Button';

import { PropertyFilters } from '../components/PropertyFilters';
import { PropertyGrid } from '../components/PropertyGrid';
import { PropertySummary } from '../components/PropertySummary';
import { PropertyTable } from '../components/PropertyTable';
import { usePropertyListing } from '../hooks/usePropertyListing';
import { usePropertyStore } from '../store/propertyStore';

export function PropertiesPage() {
  const properties = usePropertyStore((state) => state.properties);
  const controls = usePropertyListing(properties);

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <PageHeader
        actions={
          <Button asChild>
            <Link to="/properties/add"><Plus /> Add Property</Link>
          </Button>
        }
        description="Manage your properties, capacity, residents and performance."
        title="Properties"
      />
      <PropertySummary properties={properties} />
      <PropertyFilters controls={controls} />
      <section
        aria-live="polite"
        className="ui-view-enter"
        key={`${controls.view}-${controls.pagination.page}`}
      >
        {controls.view === 'grid' ? (
          <PropertyGrid properties={controls.pageItems} />
        ) : (
          <PropertyTable pagination={controls.pagination} properties={controls.pageItems} />
        )}
      </section>
      {controls.view === 'grid' && controls.filtered.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <Pagination {...controls.pagination} />
        </div>
      ) : null}
    </div>
  );
}
