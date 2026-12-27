import { useMemo } from 'react';

import { usePropertyStore } from '@/features/properties/store/propertyStore';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { useBillingStore } from '../store/billingStore';

export function useBillingDomain() {
  const billing = useBillingStore();
  const residents = useResidentStore((state) => state.residents);
  const properties = usePropertyStore((state) => state.properties);
  const roomDomain = useRoomDomain();

  return useMemo(() => ({
    ...billing,
    residents,
    properties,
    residentMap: Object.fromEntries(residents.map((resident) => [resident.id, resident])),
    propertyMap: Object.fromEntries(properties.map((property) => [property.id, property])),
    roomDomain,
  }), [billing, residents, properties, roomDomain]);
}
