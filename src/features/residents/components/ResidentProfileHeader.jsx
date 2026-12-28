import { ArrowLeft, BedDouble, Pencil, Printer, StickyNote } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { ContactActions } from '@/components/common/ContactActions';

import { ResidentAvatar } from './ResidentAvatar';
import { ResidentStatusBadge } from './ResidentStatusBadge';

export function ResidentProfileHeader({ resident, roomDomain, onAssign, onStatus, onAddNote }) {
  const room = roomDomain.rooms.find((item) => item.id === resident.roomId);
  const bed = roomDomain.beds.find((item) => item.id === resident.bedId);
  const property = roomDomain.properties.find((item) => item.id === resident.propertyId);
  return (
    <header className="space-y-5">
      <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary" to="/residents"><ArrowLeft className="size-4" />Back to Residents</Link>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <ResidentAvatar resident={resident} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="truncate text-2xl font-semibold sm:text-3xl">{resident.fullName}</h1><ResidentStatusBadge status={resident.status} /></div>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{resident.residentId}</p>
          <p className="mt-2 text-sm text-muted-foreground">{resident.mobile} · {resident.email || 'No email'} · {property?.name ?? 'No allocation'}{room ? ` · Room ${room.number}` : ''}{bed ? ` / Bed ${bed.number}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ContactActions
            message={`Hello ${resident.fullName}, this is HPM management.`}
            name={resident.fullName}
            phone={resident.whatsappNumber || resident.mobile}
          />
          <Button asChild variant="secondary"><Link to={`/residents/${resident.id}/edit`}><Pencil />Edit Resident</Link></Button>
          <Button onClick={onAssign}><BedDouble />{resident.bedId ? 'Change Bed' : 'Assign Bed'}</Button>
          <Button onClick={onAddNote} variant="secondary"><StickyNote />Add Note</Button>
          <Button onClick={onStatus} variant="secondary">Change Status</Button>
          <Button aria-label="Print resident profile" onClick={() => window.print()} size="icon" variant="ghost"><Printer /></Button>
        </div>
      </div>
    </header>
  );
}
