import { Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';

import { BookingForm } from '../components/BookingForm';
import { BookingsNav } from '../components/BookingsNav';
import { useBookingStore } from '../store/bookingStore';

export function EditBookingPage() {
  const { bookingId } = useParams();
  const booking = useBookingStore((state) => state.getBookingById(bookingId));
  if (!booking) return <Navigate replace to="/404" />;
  return <div className="mx-auto max-w-5xl space-y-6"><BookingsNav /><PageHeader description={`Editing ${booking.id}. Reservation and payment history are preserved.`} title="Edit Booking" /><BookingForm booking={booking} /></div>;
}
