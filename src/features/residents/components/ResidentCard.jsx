import { BedDouble, Eye, Mail, Pencil, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

import { EmptyState } from '@/components/common/EmptyState';
import { ContactActions } from '@/components/common/ContactActions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { formatResidentDate } from '../utils/residentHelpers';
import { ResidentAvatar } from './ResidentAvatar';
import { ResidentStatusBadge } from './ResidentStatusBadge';

export function ResidentCards({ residents, roomDomain }) {
  if (!residents.length) return <Card><EmptyState description="Try changing your search or filters." title="No residents found" /></Card>;
  return (
    <div className="ui-stagger grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {residents.map((resident) => {
        const room = roomDomain.rooms.find((item) => item.id === resident.roomId);
        const bed = roomDomain.beds.find((item) => item.id === resident.bedId);
        const property = roomDomain.properties.find((item) => item.id === resident.propertyId);
        return (
          <Card className="p-5" key={resident.id}>
            <div className="flex items-start gap-3"><ResidentAvatar resident={resident} /><div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{resident.fullName}</h2><p className="font-mono text-[10px] text-muted-foreground">{resident.residentId}</p></div><ResidentStatusBadge status={resident.status} /></div>
            <div className="mt-5 space-y-2 text-xs text-muted-foreground"><p className="flex items-center gap-2"><Phone className="size-3.5" />{resident.mobile}</p><p className="flex min-w-0 items-center gap-2"><Mail className="size-3.5 shrink-0" /><span className="truncate">{resident.email || 'No email'}</span></p><p className="flex items-center gap-2"><BedDouble className="size-3.5" />{property?.name ?? 'No allocation'} · Room {room?.number ?? '—'} / Bed {bed?.number ?? '—'}</p></div>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-border py-4 text-sm"><div><dt className="text-xs text-muted-foreground">Check-in</dt><dd className="mt-1 font-medium">{formatResidentDate(resident.checkInDate)}</dd></div><div><dt className="text-xs text-muted-foreground">Monthly Rent</dt><dd className="mt-1 font-medium">{formatCurrency(resident.monthlyRent ?? 0)}</dd></div></dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild className="min-w-32 flex-1" size="sm"><Link to={`/residents/${resident.id}`}><Eye /> View Profile</Link></Button>
              <ContactActions compact message={`Hello ${resident.fullName}, this is HPM management.`} name={resident.fullName} phone={resident.whatsappNumber || resident.mobile} />
              <Button aria-label={`Edit ${resident.fullName}`} asChild size="icon" variant="secondary"><Link to={`/residents/${resident.id}/edit`}><Pencil /></Link></Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
