import { create } from 'zustand';

import { localStorageService } from '@/services/storage/localStorage';

function getInitialTheme() {
  const storedTheme = localStorageService.get('theme');

  if (storedTheme === 'light' || storedTheme === 'dark') {
    return storedTheme;
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export const useThemeStore = create((set) => ({
  theme: getInitialTheme(),
  setTheme(theme) {
    localStorageService.set('theme', theme);
    set({ theme });
  },
  toggleTheme() {
    set((state) => {
      const theme = state.theme === 'dark' ? 'light' : 'dark';
      localStorageService.set('theme', theme);
      return { theme };
    });
  },
}));
