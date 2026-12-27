import { create } from 'zustand';

import { localStorageService } from '@/services/storage/localStorage';

export const useUiStore = create((set) => ({
  sidebarCollapsed:
    localStorageService.get('sidebar-collapsed', false) === true,
  mobileSidebarOpen: false,
  toggleSidebar() {
    set((state) => {
      const sidebarCollapsed = !state.sidebarCollapsed;
      localStorageService.set('sidebar-collapsed', sidebarCollapsed);
      return { sidebarCollapsed };
    });
  },
  setMobileSidebarOpen(mobileSidebarOpen) {
    set({ mobileSidebarOpen });
  },
}));
