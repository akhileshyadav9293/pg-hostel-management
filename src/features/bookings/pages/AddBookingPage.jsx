import { PageHeader } from '@/components/common/PageHeader';

import { BookingForm } from '../components/BookingForm';
import { BookingsNav } from '../components/BookingsNav';

export function AddBookingPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><BookingsNav /><PageHeader description="Create an enquiry, booking or bed reservation with optional advance details." title="Create Booking" /><BookingForm /></div>;
}
