import { Banknote, BedDouble, CalendarCheck, Pencil, Printer } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/cn';

import { BookingAmount } from '../components/BookingAmount';
import { BookingCancellationDialog } from '../components/BookingCancellationDialog';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { BookingsNav } from '../components/BookingsNav';
import { CheckInConversionDialog } from '../components/CheckInConversionDialog';
import { ReservationExpiry } from '../components/ReservationExpiry';
import { useBookings } from '../hooks/useBookings';
import { useBookingStore } from '../store/bookingStore';
import { bookingTotal } from '../utils/bookingHelpers';

const tabs = ['Overview', 'Applicant Information', 'Property & Bed Details', 'Booking Amount', 'Payment Records', 'Reservation History', 'Activity Timeline', 'Notes'];

export function BookingDetailsPage() {
  const { bookingId } = useParams();
  const domain = useBookings();
  const booking = domain.bookings.find((item) => item.id === bookingId);
  const store = useBookingStore();
  const [tab, setTab] = useState('Overview');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  if (!booking) return <Navigate replace to="/404" />;
  const reservation = domain.reservations.find((item) => item.id === booking.reservationId) ?? null;
  const payments = domain.payments.filter((item) => item.bookingId === booking.id);
  const activities = domain.activities.filter((item) => item.bookingId === booking.id);
  const reservations = domain.reservations.filter((item) => item.bookingId === booking.id);
  const property = domain.roomDomain.properties.find((item) => item.id === booking.propertyId);
  const building = domain.roomDomain.buildings.find((item) => item.id === booking.buildingId);
  const floor = domain.roomDomain.floors.find((item) => item.id === booking.floorId);
  const room = domain.roomDomain.rooms.find((item) => item.id === booking.roomId);
  const bed = domain.roomDomain.beds.find((item) => item.id === booking.bedId);
  const confirm = () => {
    const result = reservation ? store.updateReservation(reservation.id, { status: 'Confirmed' }) : store.createReservation({ ...booking, bookingId: booking.id, expiresAt: new Date(Date.now() + domain.settings.reservationExpiryHours * 3600000).toISOString() });
    if (!result.ok) return toast.error(result.error);
    toast.success('Booking confirmed and bed reserved');
  };
  const detailCards = [
    ['Applicant', booking.residentName], ['Mobile', booking.residentPhone], ['Property', property?.name], ['Building', building?.name], ['Floor', floor?.name], ['Room', room?.number], ['Bed', bed?.number], ['Booking date', formatDate(booking.bookingDate)], ['Expected check-in', formatDate(booking.expectedCheckInDate)], ['Expected checkout', formatDate(booking.expectedCheckOutDate)], ['Monthly rent', formatCurrency(booking.monthlyRent)], ['Security deposit', formatCurrency(booking.securityDeposit)],
  ];
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <BookingsNav />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold">{booking.id}</h1><BookingStatusBadge status={booking.status} /><StatusBadge status={booking.paymentStatus} /></div><p className="mt-1 text-sm text-muted-foreground">{booking.residentName} · {booking.residentPhone} · {formatDate(booking.bookingDate)}</p></div>
        <div className="flex flex-wrap gap-2 print:hidden"><Button asChild variant="secondary"><Link to={`/bookings/${booking.id}/edit`}><Pencil />Edit Booking</Link></Button>{!reservation && ['Pending', 'Enquiry', 'Reserved'].includes(booking.status) ? <Button onClick={confirm}><CalendarCheck />Create Reservation</Button> : null}{reservation?.status === 'Active' ? <Button onClick={() => { const result = store.updateReservation(reservation.id, { status: 'Confirmed' }); toast[result.ok ? 'success' : 'error'](result.ok ? 'Reservation confirmed' : result.error); }}><CalendarCheck />Confirm Reservation</Button> : null}{reservation && ['Active', 'Confirmed'].includes(reservation.status) ? <Button onClick={() => { setExpiresAt(reservation.expiresAt.slice(0, 10)); setExtendOpen(true); }}>Extend Reservation</Button> : null}{reservation && ['Active', 'Confirmed'].includes(reservation.status) ? <Button onClick={() => setCheckInOpen(true)}><BedDouble />Convert / Check-in</Button> : null}{!['Cancelled', 'Checked In', 'Expired'].includes(booking.status) ? <Button onClick={() => setCancelOpen(true)} variant="ghost">Cancel Booking</Button> : null}<Button aria-label="Print booking" onClick={() => window.print()} size="icon" variant="ghost"><Printer /></Button></div>
      </div>
      <ReservationExpiry reservation={reservation} />
      <div aria-label="Booking detail tabs" className="flex overflow-x-auto rounded-xl border border-border bg-card p-1 print:hidden" role="tablist">{tabs.map((item) => <button aria-selected={tab === item} className={cn('shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium', tab === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={item} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}</div>
      <section role="tabpanel">
        {tab === 'Overview' ? <div className="grid gap-5 xl:grid-cols-[1.4fr_0.6fr]"><Card className="p-5"><h2 className="font-semibold">Booking Overview</h2><dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{detailCards.map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value || '—'}</dd></div>)}</dl></Card><BookingAmount booking={booking} /></div> : null}
        {tab === 'Applicant Information' ? <Card className="p-5"><h2 className="font-semibold">Applicant Information</h2><dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[['Full name', booking.residentName], ['Mobile', booking.residentPhone], ['Alternate mobile', booking.alternatePhone], ['Email', booking.applicantEmail], ['Gender', booking.gender], ['Date of birth', formatDate(booking.dateOfBirth)], ['Occupation', booking.occupation], ['Company / College', booking.companyOrCollege], ['Current city', booking.currentCity], ['Source', booking.source]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value || '—'}</dd></div>)}</dl></Card> : null}
        {tab === 'Property & Bed Details' ? <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><BedDouble className="size-4 text-primary" />Property & Bed Details</h2><dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['Property', property?.name], ['Building', building?.name], ['Floor', floor?.name], ['Room', room?.number], ['Bed', bed?.number], ['Bed type', bed?.type], ['Room capacity', room?.bedCapacity], ['Status', bed?.status]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value || '—'}</dd></div>)}</dl></Card> : null}
        {tab === 'Booking Amount' ? <BookingAmount booking={booking} /> : null}
        {tab === 'Payment Records' ? <Card className="overflow-hidden"><table className="w-full text-left text-sm"><thead className="bg-muted"><tr>{['Date', 'Method', 'Amount', 'Reference', 'Status'].map((head) => <th className="px-4 py-3" key={head}>{head}</th>)}</tr></thead><tbody className="divide-y divide-border">{payments.map((payment) => <tr key={payment.id}><td className="px-4 py-3">{formatDate(payment.paidAt?.slice(0, 10))}</td><td className="px-4 py-3">{payment.method}</td><td className="px-4 py-3">{formatCurrency(payment.amount)}</td><td className="px-4 py-3">{payment.reference || '—'}</td><td className="px-4 py-3"><StatusBadge status={payment.status} /></td></tr>)}</tbody></table>{!payments.length ? <p className="p-5 text-sm text-muted-foreground">No advance payment records.</p> : null}</Card> : null}
        {tab === 'Reservation History' ? <Card className="p-5"><h2 className="font-semibold">Reservation History</h2><ul className="mt-4 divide-y divide-border">{reservations.map((item) => <li className="py-3" key={item.id}><p className="text-sm font-medium">{item.id} · {item.status}</p><p className="text-xs text-muted-foreground">{formatDate(item.startDate)} · Expires {new Date(item.expiresAt).toLocaleString('en-IN')} · {item.notes}</p></li>)}</ul>{!reservations.length ? <p className="mt-4 text-sm text-muted-foreground">No reservation created.</p> : null}</Card> : null}
        {tab === 'Activity Timeline' ? <Card className="p-5"><ul className="space-y-5">{activities.map((activity) => <li className="border-l-2 border-primary/30 pl-4" key={activity.id}><p className="text-sm font-medium">{activity.title}</p><p className="text-xs text-muted-foreground">{activity.description}</p><p className="mt-1 text-[11px] text-muted-foreground">{activity.by} · {new Date(activity.at).toLocaleString('en-IN')}</p></li>)}</ul></Card> : null}
        {tab === 'Notes' ? <Card className="p-5"><dl className="space-y-5"><div><dt className="text-xs text-muted-foreground">Booking notes</dt><dd className="mt-1 text-sm">{booking.notes || '—'}</dd></div><div><dt className="text-xs text-muted-foreground">Special instructions</dt><dd className="mt-1 text-sm">{booking.specialInstructions || '—'}</dd></div><div><dt className="text-xs text-muted-foreground">Internal remarks</dt><dd className="mt-1 text-sm">{booking.internalRemarks || '—'}</dd></div><div><dt className="text-xs text-muted-foreground">Reference</dt><dd className="mt-1 text-sm">{booking.referenceName || '—'} · {booking.sourceDetails || '—'}</dd></div></dl></Card> : null}
      </section>
      <BookingCancellationDialog booking={booking} onOpenChange={setCancelOpen} open={cancelOpen} />
      <CheckInConversionDialog booking={booking} onOpenChange={setCheckInOpen} open={checkInOpen} />
      <Dialog open={extendOpen} onOpenChange={setExtendOpen}><DialogContent><DialogTitle className="text-lg font-semibold">Extend Reservation</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">Expiry must remain later than reservation creation.</DialogDescription><div className="mt-5"><label className="text-sm font-medium">New expiry date<Input className="mt-2" onChange={(event) => setExpiresAt(event.target.value)} type="date" value={expiresAt} /></label></div><div className="mt-5 flex justify-end gap-2"><Button onClick={() => setExtendOpen(false)} variant="secondary">Cancel</Button><Button onClick={() => { const result = store.updateReservation(reservation.id, { expiresAt: `${expiresAt}T23:59:00.000Z` }); if (!result.ok) toast.error(result.error); else { toast.success('Reservation extended'); setExtendOpen(false); } }}>Extend</Button></div></DialogContent></Dialog>
    </div>
  );
}
