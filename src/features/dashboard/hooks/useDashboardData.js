import { useMemo } from 'react';

import { useDashboardStore } from '../store/useDashboardStore';
import { buildDashboardView } from '../utils/buildDashboardView';

export function useDashboardData() {
  const dataset = useDashboardStore((state) => state.dataset);
  const propertyId = useDashboardStore((state) => state.propertyId);
  const datePreset = useDashboardStore((state) => state.datePreset);
  const customFrom = useDashboardStore((state) => state.customFrom);
  const customTo = useDashboardStore((state) => state.customTo);

  return useMemo(
    () => buildDashboardView(dataset, { propertyId, datePreset, customFrom, customTo }),
    [dataset, propertyId, datePreset, customFrom, customTo],
  );
}
