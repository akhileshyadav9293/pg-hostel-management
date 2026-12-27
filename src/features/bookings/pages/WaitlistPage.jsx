import { Download, Mail, Pencil, Plus, SearchCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { BookingsNav } from '../components/BookingsNav';
import { WaitlistForm } from '../components/WaitlistForm';
import { useBookingStore } from '../store/bookingStore';
import { waitlistCsv } from '../services/bookingService';
import { formatDate } from '@/utils/date';

export function WaitlistPage() {
  const store = useBookingStore();
  const roomDomain = useRoomDomain();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const columns = [
    { key: 'residentName', header: 'Applicant', render: (value, entry) => <div><p className="font-medium">{value}</p><p className="text-xs text-muted-foreground">{entry.residentPhone}</p></div> },
    { key: 'propertyId', header: 'Property', render: (value) => roomDomain.properties.find((item) => item.id === value)?.name ?? '—' },
    { key: 'roomId', header: 'Preferred Room', render: (value) => roomDomain.rooms.find((item) => item.id === value)?.number ?? 'Any room' },
    { key: 'preferredCheckInDate', header: 'Expected Check-in', render: (value) => formatDate(value) },
    { key: 'priority', header: 'Priority' },
    { key: 'status', header: 'Status', render: (value) => <StatusBadge status={value} /> },
    { key: 'actions', header: 'Actions', render: (_, entry) => <div className="flex"><Button aria-label={`Edit ${entry.residentName}`} onClick={() => { setEditing(entry); setOpen(true); }} size="icon" variant="ghost"><Pencil /></Button>{!['Converted', 'Cancelled'].includes(entry.status) ? <><Button aria-label={`Mark ${entry.residentName} contacted`} onClick={() => { const result = store.updateWaitlist(entry.id, { status: 'Contacted', notes: `${entry.notes} Contacted.` }); toast[result.ok ? 'success' : 'error'](result.ok ? 'Applicant contacted' : result.error); }} size="icon" variant="ghost"><Mail /></Button><Button aria-label={`Check availability for ${entry.residentName}`} onClick={() => { const available = roomDomain.beds.some((bed) => bed.roomId === entry.roomId && bed.status === 'Available'); if (available) store.updateWaitlist(entry.id, { status: 'Bed Available' }); toast[available ? 'success' : 'info'](available ? 'Matching bed available' : 'No matching available bed'); }} size="icon" variant="ghost"><SearchCheck /></Button><Button onClick={() => { const result = store.promoteWaitlist(entry.id, { monthlyRent: roomDomain.rooms.find((room) => room.id === entry.roomId)?.monthlyRent ?? 0, bookingAmount: 0 }); if (!result.ok) return toast.error(result.error); toast.success('Booking created from waitlist'); navigate(`/bookings/${result.data.booking.id}`); }} size="sm" variant="ghost">Create booking</Button></> : null}<Button aria-label={`Cancel ${entry.residentName}`} onClick={() => { const result = store.removeFromWaitlist(entry.id, 'Cancelled by manager.'); toast[result.ok ? 'success' : 'error'](result.ok ? 'Waitlist entry cancelled' : result.error); }} size="icon" variant="ghost"><X /></Button></div> },
  ];
  return <div className="mx-auto max-w-[1600px] space-y-6"><BookingsNav /><PageHeader actions={<div className="flex flex-wrap gap-2"><Button onClick={() => { waitlistCsv(store.waitlist, roomDomain); toast.success('Waitlist exported'); }} variant="secondary"><Download />Export CSV</Button><Button onClick={() => { setEditing(null); setOpen(true); }}><Plus />Add to Waitlist</Button></div>} description="Prospective applicants waiting for a matching property, room or bed." title="Waitlist" /><DataTable caption="Waitlist" columns={columns} data={store.waitlist} emptyState={{ title: 'No waitlist entries', description: 'Add an applicant when no eligible bed is available.' }} getRowId={(row) => row.id} /><WaitlistForm entry={editing} onOpenChange={(value) => { setOpen(value); if (!value) setEditing(null); }} open={open} /></div>;
}
