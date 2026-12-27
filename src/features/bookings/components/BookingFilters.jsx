import { ListFilter } from 'lucide-react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

export function BookingFilters({ controls, properties, buildings, floors, rooms }) {
  const { filters } = controls;
  const one = (label, values) => [{ label: `All ${label}`, value: 'all' }, ...values];
  return (
    <Card className="space-y-3 p-4">
      <div className="grid gap-3 xl:grid-cols-[minmax(260px,1fr)_repeat(3,minmax(150px,auto))]">
        <SearchInput onChange={(event) => controls.setSearch(event.target.value)} placeholder="Search booking ID, applicant, property, room or bed" value={controls.search} />
        <FilterDropdown label="Property" onChange={(event) => controls.setFilter('propertyId', event.target.value)} options={one('properties', properties.map((item) => ({ label: item.name, value: item.id })))} value={filters.propertyId ?? 'all'} />
        <FilterDropdown label="Booking status" onChange={(event) => controls.setFilter('status', event.target.value)} options={one('statuses', controls.options.statuses)} value={filters.status ?? 'all'} />
        <FilterDropdown label="Payment status" onChange={(event) => controls.setFilter('paymentStatus', event.target.value)} options={one('payment statuses', controls.options.paymentStatuses)} value={filters.paymentStatus ?? 'all'} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <FilterDropdown label="Building" onChange={(event) => controls.setFilter('buildingId', event.target.value)} options={one('buildings', buildings.map((item) => ({ label: item.name, value: item.id })))} value={filters.buildingId ?? 'all'} />
        <FilterDropdown label="Floor" onChange={(event) => controls.setFilter('floorId', event.target.value)} options={one('floors', floors.map((item) => ({ label: item.name, value: item.id })))} value={filters.floorId ?? 'all'} />
        <FilterDropdown label="Room" onChange={(event) => controls.setFilter('roomId', event.target.value)} options={one('rooms', rooms.map((item) => ({ label: `Room ${item.number}`, value: item.id })))} value={filters.roomId ?? 'all'} />
        <FilterDropdown label="Gender" onChange={(event) => controls.setFilter('gender', event.target.value)} options={one('genders', controls.options.genders)} value={filters.gender ?? 'all'} />
        <FilterDropdown label="Booking source" onChange={(event) => controls.setFilter('source', event.target.value)} options={one('sources', controls.options.sources)} value={filters.source ?? 'all'} />
        <FilterDropdown label="Sort" onChange={(event) => controls.setSort(event.target.value)} options={controls.options.sorts} value={controls.sort} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Input aria-label="Booking date from" onChange={(event) => controls.setFilter('bookingFrom', event.target.value)} type="date" value={filters.bookingFrom ?? ''} />
        <Input aria-label="Booking date to" onChange={(event) => controls.setFilter('bookingTo', event.target.value)} type="date" value={filters.bookingTo ?? ''} />
        <Input aria-label="Check-in date from" onChange={(event) => controls.setFilter('checkInFrom', event.target.value)} type="date" value={filters.checkInFrom ?? ''} />
        <Input aria-label="Check-in date to" onChange={(event) => controls.setFilter('checkInTo', event.target.value)} type="date" value={filters.checkInTo ?? ''} />
        <Input aria-label="Minimum rent" min="0" onChange={(event) => controls.setFilter('rentMin', event.target.value)} placeholder="Minimum rent" type="number" value={filters.rentMin ?? ''} />
        <Input aria-label="Maximum rent" min="0" onChange={(event) => controls.setFilter('rentMax', event.target.value)} placeholder="Maximum rent" type="number" value={filters.rentMax ?? ''} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button onClick={controls.clear} size="sm" variant="ghost"><ListFilter />Clear filters</Button>
        <FilterDropdown label="Items per page" onChange={(event) => controls.setPageSize(Number(event.target.value))} options={['6', '12', '24', '36']} value={String(controls.pageSize)} />
      </div>
    </Card>
  );
}
