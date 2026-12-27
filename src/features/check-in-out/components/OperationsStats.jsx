import { BedDouble, CalendarCheck, CalendarClock, ClipboardCheck, Clock3, DoorClosed, LogIn, LogOut } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';

export function OperationsStats({ checkIns, checkOuts, inspections, occupiedBeds }) {
  const today = new Date().toISOString().slice(0, 10);
  const stats = [
    ['Total Check-ins', checkIns.length, LogIn],
    ["Today's Check-ins", checkIns.filter((item) => item.checkInDate === today).length, CalendarCheck],
    ['Upcoming Check-ins', checkIns.filter((item) => item.checkInDate > today && item.status === 'Scheduled').length, CalendarClock],
    ['Pending Check-ins', checkIns.filter((item) => item.status === 'Scheduled').length, Clock3],
    ['Total Check-outs', checkOuts.length, LogOut],
    ["Today's Check-outs", checkOuts.filter((item) => item.checkOutDate === today).length, DoorClosed],
    ['Upcoming Check-outs', checkOuts.filter((item) => item.checkOutDate > today && item.status !== 'Completed').length, CalendarClock],
    ['Pending Inspections', inspections.filter((item) => item.status === 'Pending').length, ClipboardCheck],
    ['Completed Check-outs', checkOuts.filter((item) => item.status === 'Completed').length, DoorClosed],
    ['Currently Occupied Beds', occupiedBeds, BedDouble],
  ];
  return <section aria-label="Check-in and check-out summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([title, value, Icon]) => <StatCard icon={Icon} key={title} title={title} value={value} />)}</section>;
}
