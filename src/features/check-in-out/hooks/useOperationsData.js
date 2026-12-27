import { useMemo } from 'react';

import { useBookingStore } from '@/features/bookings/store/bookingStore';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { useCheckInOutStore } from '../store/checkInOutStore';

export function useOperationsData() {
  const checkIns = useCheckInOutStore((state) => state.checkIns);
  const checkOuts = useCheckInOutStore((state) => state.checkOuts);
  const inspections = useCheckInOutStore((state) => state.inspections);
  const activities = useCheckInOutStore((state) => state.activities);
  const bookings = useBookingStore((state) => state.bookings);
  const reservations = useBookingStore((state) => state.reservations);
  const residents = useResidentStore((state) => state.residents);
  const roomDomain = useRoomDomain();

  return useMemo(() => ({
    checkIns,
    checkOuts,
    inspections,
    activities,
    bookings,
    reservations,
    residents,
    roomDomain,
  }), [checkIns, checkOuts, inspections, activities, bookings, reservations, residents, roomDomain]);
}
