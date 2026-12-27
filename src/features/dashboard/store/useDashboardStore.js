import { subDays } from 'date-fns';
import { create } from 'zustand';

import { demoPropertyOptions } from '@/data/mock/demoData';
import { localStorageService } from '@/services/storage/localStorage';

import {
  DATE_PRESETS,
  DEFAULT_FILTERS,
  FILTER_STORAGE_KEY,
  REFRESH_DELAY_MS,
} from '../constants/dashboardConstants';
import { createDashboardDataset } from '../data/createDashboardDataset';
import { isDateKey, toDateKey } from '../utils/dateRange';

function loadFilters() {
  try {
    const stored = localStorageService.get(FILTER_STORAGE_KEY) ?? {};

    return {
      datePreset: DATE_PRESETS.some((option) => option.value === stored.datePreset)
        ? stored.datePreset
        : DEFAULT_FILTERS.datePreset,
      propertyId: demoPropertyOptions.some((option) => option.value === stored.propertyId)
        ? stored.propertyId
        : DEFAULT_FILTERS.propertyId,
      customFrom: isDateKey(stored.customFrom) ? stored.customFrom : DEFAULT_FILTERS.customFrom,
      customTo: isDateKey(stored.customTo) ? stored.customTo : DEFAULT_FILTERS.customTo,
    };
  } catch {
    return DEFAULT_FILTERS;
  }
}

function saveFilters({ datePreset, propertyId, customFrom, customTo }) {
  try {
    localStorageService.set(FILTER_STORAGE_KEY, { datePreset, propertyId, customFrom, customTo });
  } catch {
    // Storage can be full or blocked; the filters still apply for this visit.
  }
}

export const useDashboardStore = create((set, get) => {
  const updateFilters = (changes) => {
    set(changes);
    saveFilters(get());
  };

  return {
    ...loadFilters(),
    dataset: createDashboardDataset(),
    isRefreshing: false,
    setPropertyId(propertyId) {
      updateFilters({ propertyId });
    },
    setDatePreset(datePreset) {
      const { customFrom, customTo } = get();
      const today = new Date();

      updateFilters({
        datePreset,
        ...(datePreset === 'custom' && {
          customFrom: customFrom || toDateKey(subDays(today, 29)),
          customTo: customTo || toDateKey(today),
        }),
      });
    },
    setCustomRange(changes) {
      updateFilters(changes);
    },
    /** Rebuilds the displayed data. Resolves to false if a refresh is already running. */
    async refresh() {
      if (get().isRefreshing) return false;
      set({ isRefreshing: true });

      try {
        await new Promise((resolve) => setTimeout(resolve, REFRESH_DELAY_MS));
        set({ dataset: createDashboardDataset() });
        return true;
      } finally {
        set({ isRefreshing: false });
      }
    },
  };
});
