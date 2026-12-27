import { Toaster } from 'sonner';

import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { useThemeStore } from '@/store/useThemeStore';

export function AppProviders({ children }) {
  const theme = useThemeStore((state) => state.theme);

  return (
    <ThemeProvider>
      {children}
      <Toaster
        closeButton
        position="top-right"
        richColors
        theme={theme}
        toastOptions={{ className: 'font-sans' }}
      />
    </ThemeProvider>
  );
}
