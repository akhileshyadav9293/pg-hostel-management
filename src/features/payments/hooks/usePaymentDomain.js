import { useMemo } from 'react';

import { useBillingStore } from '@/features/billing/store/billingStore';
import { useCheckInOutStore } from '@/features/check-in-out/store/checkInOutStore';
import { usePropertyStore } from '@/features/properties/store/propertyStore';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';

import { usePaymentStore } from '../store/paymentStore';

export function usePaymentDomain() {
  const payments = usePaymentStore();
  const properties = usePropertyStore((state) => state.properties);
  const residents = useResidentStore((state) => state.residents);
  const invoices = useBillingStore((state) => state.invoices);
  const checkOuts = useCheckInOutStore((state) => state.checkOuts);
  const roomDomain = useRoomDomain();
  return useMemo(() => ({
    ...payments,
    securityDeposits: payments.deposits,
    depositCollections: payments.depositCollections,
    depositDeductions: payments.depositDeductions,
    properties,
    residents,
    invoices,
    checkOuts,
    roomDomain,
    propertyMap: Object.fromEntries(properties.map((item) => [item.id, item])),
    residentMap: Object.fromEntries(residents.map((item) => [item.id, item])),
  }), [payments, properties, residents, invoices, checkOuts, roomDomain]);
}
