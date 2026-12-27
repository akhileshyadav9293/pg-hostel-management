import { CalendarCheck, CalendarClock, CalendarX, CircleCheck, Clock3, IndianRupee, Inbox, LoaderCircle, UserRoundCheck, UsersRound } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

export function BookingStats({ bookings, reservations = [], waitlist }) {
  const today = new Date().toISOString().slice(0, 10);
  const count = (status) => bookings.filter((booking) => booking.status === status).length;
  const totalAmount = bookings.reduce((sum, booking) => sum + Number(booking.bookingAmount || 0), 0);
  const stats = [
    ['Total Bookings', bookings.length, CalendarCheck],
    ['Pending Bookings', count('Pending'), Clock3],
    ['Reserved Bookings', new Set(reservations.filter((item) => ['Active', 'Confirmed'].includes(item.status)).map((item) => item.bookingId).filter(Boolean)).size, CalendarClock],
    ['Confirmed', count('Confirmed'), CircleCheck],
    ["Today's Check-ins", bookings.filter((item) => item.expectedCheckInDate === today).length, UserRoundCheck],
    ['Upcoming Check-ins', bookings.filter((item) => item.expectedCheckInDate > today && ['Reserved', 'Confirmed'].includes(item.status)).length, CalendarClock],
    ['Cancelled Bookings', count('Cancelled'), CalendarX],
    ['Expired Reservations', count('Expired'), LoaderCircle],
    ['Waitlisted Enquiries', waitlist.length, UsersRound],
    ['Booking Amount Recorded', formatCurrency(totalAmount), IndianRupee],
  ];
  return <section aria-label="Booking summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([title, value, Icon]) => <StatCard icon={Icon} key={title} title={title} value={value} />)}</section>;
}
