import { Outlet } from 'react-router-dom';

import { Sidebar } from '@/layouts/Sidebar';
import { Topbar } from '@/layouts/Topbar';
import { useUiStore } from '@/store/useUiStore';
import { cn } from '@/utils/cn';

export function ProtectedLayout() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  return (
    <div className="min-h-dvh bg-background">
      <Sidebar />
      <div
        className={cn(
          'min-h-dvh transition-[padding] duration-200',
          collapsed ? 'lg:pl-20' : 'lg:pl-64',
        )}
      >
        <Topbar />
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
