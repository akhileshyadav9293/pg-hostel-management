import { csvEscape } from '@/features/residents/utils/residentHelpers';

export function bookingCsv(bookings, roomDomain) {
  const rows = [
    ['Booking ID', 'Applicant', 'Mobile', 'Email', 'Property', 'Building', 'Room', 'Bed', 'Booking Date', 'Expected Check-in', 'Expected Check-out', 'Monthly Rent', 'Booking Amount', 'Amount Received', 'Payment Status', 'Booking Status'],
    ...bookings.map((booking) => [
      booking.id, booking.residentName, booking.residentPhone, booking.applicantEmail,
      roomDomain.properties.find((item) => item.id === booking.propertyId)?.name,
      roomDomain.buildings.find((item) => item.id === booking.buildingId)?.name,
      roomDomain.rooms.find((item) => item.id === booking.roomId)?.number,
      roomDomain.beds.find((item) => item.id === booking.bedId)?.number,
      booking.bookingDate, booking.expectedCheckInDate, booking.expectedCheckOutDate,
      booking.monthlyRent, booking.bookingAmount, booking.amountPaid, booking.paymentStatus, booking.status,
    ]),
  ];
  const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function waitlistCsv(waitlist, roomDomain) {
  const rows = [
    ['Applicant', 'Mobile', 'Email', 'Property', 'Room', 'Check-in', 'Priority', 'Status'],
    ...waitlist.map((entry) => [
      entry.residentName, entry.residentPhone, entry.applicantEmail ?? '',
      roomDomain.properties.find((item) => item.id === entry.propertyId)?.name,
      roomDomain.rooms.find((item) => item.id === entry.roomId)?.number,
      entry.preferredCheckInDate, entry.priority, entry.status,
    ]),
  ];
  const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
