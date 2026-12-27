import { useMemo } from 'react';

import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';

import { useResidentStore } from '../store/residentStore';

export function useResidents() {
  const residents = useResidentStore((state) => state.residents);
  const roomDomain = useRoomDomain();
  const allocations = useRoomManagementStore((state) => state.allocations);

  const enriched = useMemo(() => residents.map((resident) => {
    const allocation = allocations.find((item) => item.residentId === resident.id && item.status === 'Active') ?? null;
    return {
      ...resident,
      propertyId: allocation?.propertyId ?? resident.propertyId ?? '',
      buildingId: allocation?.buildingId ?? resident.buildingId ?? '',
      floorId: allocation?.floorId ?? resident.floorId ?? '',
      roomId: allocation?.roomId ?? resident.roomId ?? '',
      bedId: allocation?.bedId ?? resident.bedId ?? '',
      checkInDate: allocation?.allocationDate ?? resident.checkInDate ?? '',
      expectedCheckOutDate: allocation?.expectedVacatingDate ?? resident.expectedCheckOutDate ?? '',
      monthlyRent: allocation?.monthlyRent ?? resident.monthlyRent ?? 0,
      allocation,
    };
  }), [residents, allocations]);

  return { residents: enriched, roomDomain };
}
