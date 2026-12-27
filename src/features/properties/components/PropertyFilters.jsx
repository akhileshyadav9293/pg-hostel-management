import { LayoutGrid, ListFilter, Rows3 } from 'lucide-react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

import { PROPERTY_STATUSES, PROPERTY_TYPES } from '../data/propertyConstants';

const SORT_OPTIONS = [
  { label: 'Name: A to Z', value: 'name' },
  { label: 'Occupancy: High to Low', value: 'occupancy' },
  { label: 'Newest first', value: 'newest' },
  { label: 'Oldest first', value: 'oldest' },
];

export function PropertyFilters({ controls }) {
  const { filters, cities } = controls;
  const activeFilters = Object.entries(filters).some(
    ([key, value]) => key !== 'sort' && value !== 'all' && value !== '',
  );

  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput
          className="xl:max-w-sm xl:flex-1"
          onChange={(event) => controls.setFilter('search', event.target.value)}
          placeholder="Search property name or code"
          value={filters.search}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:contents">
          <FilterDropdown
            label="Property type"
            onChange={(event) => controls.setFilter('type', event.target.value)}
            options={[{ label: 'All property types', value: 'all' }, ...PROPERTY_TYPES]}
            value={filters.type}
          />
          <FilterDropdown
            label="City"
            onChange={(event) => controls.setFilter('city', event.target.value)}
            options={[{ label: 'All cities', value: 'all' }, ...cities]}
            value={filters.city}
          />
          <FilterDropdown
            label="Status"
            onChange={(event) => controls.setFilter('status', event.target.value)}
            options={[{ label: 'All statuses', value: 'all' }, ...PROPERTY_STATUSES]}
            value={filters.status}
          />
          <FilterDropdown
            label="Sort properties"
            onChange={(event) => controls.setFilter('sort', event.target.value)}
            options={SORT_OPTIONS}
            value={filters.sort}
          />
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <Button disabled={!activeFilters} onClick={controls.clearFilters} size="sm" variant="ghost">
            <ListFilter /> Clear all
          </Button>
          <div aria-label="Property view" className="flex rounded-lg border border-border bg-muted/40 p-1">
            <button
              aria-label="Grid view"
              aria-pressed={controls.view === 'grid'}
              className={cn('rounded-md p-2', controls.view === 'grid' ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              onClick={() => controls.setView('grid')}
              type="button"
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              aria-label="Table view"
              aria-pressed={controls.view === 'table'}
              className={cn('rounded-md p-2', controls.view === 'table' ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              onClick={() => controls.setView('table')}
              type="button"
            >
              <Rows3 className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
