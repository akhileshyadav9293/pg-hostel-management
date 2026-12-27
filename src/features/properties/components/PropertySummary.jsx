import {
  Bed,
  BedDouble,
  Building2,
  DoorOpen,
  Hotel,
  Percent,
  Power,
  PowerOff,
  UsersRound,
} from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';

import { summarizeProperties, formatNumber, formatPercent } from '../utils/propertyUtils';

const definitions = [
  { id: 'total', title: 'Total Properties', icon: Hotel },
  { id: 'active', title: 'Active Properties', icon: Power },
  { id: 'inactive', title: 'Inactive Properties', icon: PowerOff },
  { id: 'buildings', title: 'Total Buildings', icon: Building2 },
  { id: 'rooms', title: 'Total Rooms', icon: DoorOpen },
  { id: 'beds', title: 'Total Beds', icon: BedDouble },
  { id: 'occupied', title: 'Occupied Beds', icon: UsersRound },
  { id: 'available', title: 'Available Beds', icon: Bed },
  { id: 'averageOccupancy', title: 'Average Occupancy', icon: Percent },
];

export function PropertySummary({ properties }) {
  const summary = summarizeProperties(properties);

  return (
    <section aria-label="Property summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {definitions.map((definition) => {
        const value =
          definition.id === 'averageOccupancy'
            ? formatPercent(summary[definition.id])
            : formatNumber(summary[definition.id]);
        return (
          <StatCard
            icon={definition.icon}
            key={definition.id}
            title={definition.title}
            value={value}
          />
        );
      })}
    </section>
  );
}
