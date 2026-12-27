import { CalendarDays, LayoutDashboard, ListFilter, UserRoundSearch } from 'lucide-react';
import { Link } from 'react-router-dom';

const links = [
  ['Dashboard', '/bookings', LayoutDashboard],
  ['Bookings', '/bookings/list', ListFilter],
  ['Calendar', '/bookings/calendar', CalendarDays],
  ['Waitlist', '/bookings/waitlist', UserRoundSearch],
];

export function BookingsNav() {
  return (
    <nav aria-label="Booking navigation" className="flex gap-1 overflow-x-auto border-b border-border">
      {links.map(([label, to, Icon]) => (
        <Link className="flex shrink-0 items-center gap-2 rounded-t-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground" key={to} to={to}>
          <Icon className="size-4" />{label}
        </Link>
      ))}
    </nav>
  );
}
