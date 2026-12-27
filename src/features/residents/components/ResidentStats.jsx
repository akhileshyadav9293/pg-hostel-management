import { BedDouble, CalendarPlus, CircleCheck, Clock3, LogOut, Percent, UserRound, UsersRound } from 'lucide-react';
import { startOfMonth } from 'date-fns';

import { StatCard } from '@/components/common/StatCard';
import { formatPercent } from '@/features/dashboard/utils/formatters';

export function ResidentStats({ residents, availableBeds }) {
  const start = startOfMonth(new Date()).toISOString().slice(0, 10);
  const active = residents.filter((resident) => ['Active', 'Notice Period'].includes(resident.status)).length;
  const counted = residents.filter((resident) => !['Enquiry', 'Checked Out', 'Inactive', 'Blacklisted'].includes(resident.status)).length;
  const totalBeds = availableBeds + counted;
  const stats = [
    ['Total Residents', residents.length, UsersRound],
    ['Active Residents', active, UserRound],
    ['New This Month', residents.filter((resident) => resident.createdAt?.slice(0, 10) >= start).length, CalendarPlus],
    ['Reserved Residents', residents.filter((resident) => resident.status === 'Reserved').length, BedDouble],
    ['Notice Period', residents.filter((resident) => resident.status === 'Notice Period').length, Clock3],
    ['Checked Out', residents.filter((resident) => resident.status === 'Checked Out').length, LogOut],
    ['Available Beds', availableBeds, CircleCheck],
    ['Occupancy Rate', formatPercent(totalBeds ? counted / totalBeds * 100 : 0), Percent],
  ];
  return <section aria-label="Resident summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([title, value, Icon]) => <StatCard icon={Icon} key={title} title={title} value={value} />)}</section>;
}
