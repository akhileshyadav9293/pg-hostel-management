import { useMemo } from 'react';

import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { useBookingStore } from '../store/bookingStore';

export function useBookings() {
  const bookings = useBookingStore((state) => state.bookings);
  const reservations = useBookingStore((state) => state.reservations);
  const payments = useBookingStore((state) => state.payments);
  const activities = useBookingStore((state) => state.activities);
  const waitlist = useBookingStore((state) => state.waitlist);
  const settings = useBookingStore((state) => state.settings);
  const roomDomain = useRoomDomain();

  return useMemo(() => ({
    bookings,
    reservations,
    payments,
    activities,
    waitlist,
    settings,
    roomDomain,
  }), [bookings, reservations, payments, activities, waitlist, settings, roomDomain]);
}
