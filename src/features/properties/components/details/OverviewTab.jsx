import { Activity, CalendarCheck, Clock3, IndianRupee, Mail, MapPin, Phone, UserRound } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { StatCard } from '@/components/common/StatCard';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/utils/date';

import { formatCurrency, fullAddress, occupancy, relativeDate } from '../../utils/propertyUtils';

function DetailList({ icon: Icon, title, rows }) {
  return (
    <Card className="p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" /> {title}
      </h3>
      <dl className="mt-4 grid gap-x-5 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 break-words font-medium">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function OverviewTab({ property }) {
  const status = occupancy(property);
  const financials = property.financials ?? {};

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={UserRound} title="Total Residents" value={status.occupiedBeds} description={`${formatCurrency(property.defaultRent)} starting rent`} />
        <StatCard icon={IndianRupee} title="Monthly Revenue" value={formatCurrency(financials.monthlyRevenue ?? 0)} />
        <StatCard icon={Clock3} title="Pending Rent" value={formatCurrency(financials.pendingRent ?? 0)} trend={financials.pendingRent ? 'Action needed' : 'All collected'} trendDirection={financials.pendingRent ? 'down' : 'up'} />
        <StatCard icon={CalendarCheck} title="Available Beds" value={status.availableBeds} description={`${status.totalBeds} total beds`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <DetailList
          icon={UserRound}
          rows={[
            ['Property type', property.type],
            ['Category', property.category],
            ['Property code', property.code],
            ['Status', property.status],
            ['Description', property.description],
            ['Opening date', formatDate(property.openingDate)],
          ]}
          title="Property Information"
        />
        <DetailList
          icon={MapPin}
          rows={[
            ['Address', fullAddress(property)],
            ['City', property.city],
            ['State', property.state],
            ['PIN code', property.pinCode],
            ['Buildings', property.buildingsCount],
            ['Floors per building', property.floors],
          ]}
          title="Address Details"
        />
        <DetailList
          icon={Phone}
          rows={[
            ['Owner', property.ownerName],
            ['Manager', property.manager],
            ['Primary contact', property.primaryContact],
            ['Alternate contact', property.alternateContact],
            ['Emergency contact', property.emergencyContact],
            ['Email', property.email],
          ]}
          title="Contact Details"
        />
        <Card className="p-5">
          <h3 className="text-sm font-semibold">Occupancy Summary</h3>
          <p className="mt-4 text-3xl font-semibold">{status.rate.toFixed(1)}%</p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${status.rate}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-3 divide-x divide-border text-center text-sm">
            <div><p className="font-semibold">{status.totalBeds}</p><p className="text-xs text-muted-foreground">Beds</p></div>
            <div><p className="font-semibold">{status.occupiedBeds}</p><p className="text-xs text-muted-foreground">Occupied</p></div>
            <div><p className="font-semibold">{status.availableBeds}</p><p className="text-xs text-muted-foreground">Available</p></div>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-border p-5">
            <h3 className="flex items-center gap-2 font-semibold"><CalendarCheck className="size-4 text-primary" /> Recent Bookings</h3>
          </div>
          {property.bookings?.length ? (
            <ul className="divide-y divide-border px-5">
              {property.bookings.slice(0, 5).map((booking) => (
                <li className="flex items-center gap-3 py-3 text-sm" key={booking.id}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{booking.resident}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(booking.date)} · {formatCurrency(booking.amount)}</p>
                  </div>
                  <StatusBadge status={booking.status} />
                </li>
              ))}
            </ul>
          ) : <p className="p-5 text-sm text-muted-foreground">No recent bookings.</p>}
        </Card>
        <Card className="overflow-hidden">
          <div className="border-b border-border p-5">
            <h3 className="flex items-center gap-2 font-semibold"><Activity className="size-4 text-primary" /> Recent Activities</h3>
          </div>
          {property.activities?.length ? (
            <ul className="divide-y divide-border px-5">
              {property.activities.slice(0, 5).map((entry) => (
                <li className="py-3 text-sm" key={entry.id}>
                  <p className="font-medium">{entry.title}</p>
                  <p className="text-xs text-muted-foreground">{entry.description}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{relativeDate(entry.at)}</p>
                </li>
              ))}
            </ul>
          ) : <p className="p-5 text-sm text-muted-foreground">No activity recorded.</p>}
        </Card>
      </div>
    </div>
  );
}
