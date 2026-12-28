import {
  Bed,
  BedDouble,
  BedSingle,
  Building2,
  Clock3,
  DoorOpen,
  IndianRupee,
  UsersRound,
} from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';

import { Sparkline } from './Sparkline';

const icons = {
  totalProperties: Building2,
  totalRooms: DoorOpen,
  totalBeds: BedDouble,
  activeResidents: UsersRound,
  occupiedBeds: Bed,
  availableBeds: BedSingle,
  monthlyRevenue: IndianRupee,
  pendingRent: Clock3,
};

export function PrimaryStats({ stats }) {
  return (
    <section aria-label="Key statistics" className="ui-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <StatCard
          description={stat.comparisonLabel}
          icon={icons[stat.id]}
          key={stat.id}
          title={stat.title}
          trend={stat.changeText}
          trendDirection={stat.direction}
          trendTone={stat.tone}
          value={stat.value}
          visual={<Sparkline tone={stat.tone} values={stat.series} />}
        />
      ))}
    </section>
  );
}
