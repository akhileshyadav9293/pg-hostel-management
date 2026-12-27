import { LayoutGrid, ListFilter, Rows3 } from 'lucide-react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

export function ResidentFilters({ controls, properties, buildings, floors, rooms, roomDomain }) {
  const option = (label, items) => [
    { label: `All ${label}`, value: 'all' },
    ...items,
  ];
  const active = controls.search || Object.values(controls.filters).some((value) => value && value !== 'all');
  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchInput
          className="xl:max-w-md xl:flex-1"
          onChange={(event) => controls.setSearch(event.target.value)}
          placeholder="Search name, ID, mobile, email, room or bed"
          value={controls.search}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:contents">
          <FilterDropdown label="Property" onChange={(event) => controls.setFilter('propertyId', event.target.value)} options={option('properties', properties.map((item) => ({ label: item.name, value: item.id })))} value={controls.filters.propertyId ?? 'all'} />
          <FilterDropdown label="Building" onChange={(event) => controls.setFilter('buildingId', event.target.value)} options={option('buildings', buildings.map((item) => ({ label: item.name, value: item.id })))} value={controls.filters.buildingId ?? 'all'} />
          <FilterDropdown label="Floor" onChange={(event) => controls.setFilter('floorId', event.target.value)} options={option('floors', floors.map((item) => ({ label: `${roomDomain?.buildingMap?.[item.buildingId]?.name ?? ''} · ${item.name}`, value: item.id })))} value={controls.filters.floorId ?? 'all'} />
          <FilterDropdown label="Room" onChange={(event) => controls.setFilter('roomId', event.target.value)} options={option('rooms', rooms.map((item) => ({ label: `Room ${item.number}`, value: item.id })))} value={controls.filters.roomId ?? 'all'} />
          <FilterDropdown label="Gender" onChange={(event) => controls.setFilter('gender', event.target.value)} options={option('genders', controls.options.genders)} value={controls.filters.gender ?? 'all'} />
          <FilterDropdown label="Status" onChange={(event) => controls.setFilter('status', event.target.value)} options={option('statuses', controls.options.statuses)} value={controls.filters.status ?? 'all'} />
          <FilterDropdown label="Occupation" onChange={(event) => controls.setFilter('occupationType', event.target.value)} options={option('occupations', controls.options.occupations)} value={controls.filters.occupationType ?? 'all'} />
          <FilterDropdown label="Sort residents" onChange={(event) => controls.setSort(event.target.value)} options={controls.options.sorts} value={controls.sort} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input aria-label="Check-in from" onChange={(event) => controls.setFilter('checkInFrom', event.target.value)} type="date" value={controls.filters.checkInFrom ?? ''} />
        <Input aria-label="Check-in to" onChange={(event) => controls.setFilter('checkInTo', event.target.value)} type="date" value={controls.filters.checkInTo ?? ''} />
        <Input aria-label="Minimum rent" min="0" onChange={(event) => controls.setFilter('rentMin', event.target.value)} placeholder="Minimum rent" type="number" value={controls.filters.rentMin ?? ''} />
        <Input aria-label="Maximum rent" min="0" onChange={(event) => controls.setFilter('rentMax', event.target.value)} placeholder="Maximum rent" type="number" value={controls.filters.rentMax ?? ''} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button disabled={!active} onClick={controls.clear} size="sm" variant="ghost"><ListFilter /> Clear filters</Button>
        <div className="flex items-center gap-2">
          <FilterDropdown label="Items per page" onChange={(event) => controls.setPageSize(Number(event.target.value))} options={['6', '12', '24', '36']} value={String(controls.pageSize)} />
          <div aria-label="Resident view" className="flex rounded-lg border border-border p-1">
            {[
              ['grid', LayoutGrid, 'Grid view'],
              ['table', Rows3, 'Table view'],
            ].map(([mode, Icon, label]) => (
              <button aria-label={label} aria-pressed={controls.view === mode} className={cn('rounded-md p-2', controls.view === mode ? 'bg-muted text-primary' : 'text-muted-foreground')} key={mode} onClick={() => controls.setView(mode)} type="button"><Icon className="size-4" /></button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
