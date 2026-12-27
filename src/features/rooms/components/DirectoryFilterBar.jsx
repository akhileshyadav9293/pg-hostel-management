import { LayoutGrid, ListFilter, Rows3 } from 'lucide-react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export function DirectoryFilterBar({
  search,
  onSearch,
  filters,
  onFilter,
  clear,
  view,
  onView,
  placeholder,
}) {
  const active = Boolean(search) || filters.some((filter) => filter.value !== 'all');
  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput
          className="xl:max-w-sm xl:flex-1"
          onChange={(event) => onSearch(event.target.value)}
          placeholder={placeholder}
          value={search}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:contents">
          {filters.map((filter) => (
            <FilterDropdown
              key={filter.key}
              label={filter.label}
              onChange={(event) => onFilter(filter.key, event.target.value)}
              options={filter.options}
              value={filter.value}
            />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button disabled={!active} onClick={clear} size="sm" variant="ghost">
            <ListFilter /> Clear filters
          </Button>
          {onView ? (
            <div aria-label="View" className="flex rounded-lg border border-border p-1">
              {[
                ['grid', LayoutGrid, 'Grid view'],
                ['table', Rows3, 'Table view'],
              ].map(([mode, Icon, label]) => (
                <button
                  aria-label={label}
                  aria-pressed={view === mode}
                  className={cn('rounded-md p-2', view === mode ? 'bg-muted text-primary' : 'text-muted-foreground')}
                  key={mode}
                  onClick={() => onView(mode)}
                  type="button"
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
