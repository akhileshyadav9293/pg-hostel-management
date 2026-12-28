import { Outlet, useLocation } from 'react-router-dom';

import { Sidebar } from '@/layouts/Sidebar';
import { Topbar } from '@/layouts/Topbar';
import { useUiStore } from '@/store/useUiStore';
import { cn } from '@/utils/cn';

export function ProtectedLayout() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const location = useLocation();

  return (
    <div className="min-h-dvh bg-background">
      <Sidebar />
      <div
        className={cn(
          'min-h-dvh transition-[padding] duration-300 ease-out',
          collapsed ? 'lg:pl-20' : 'lg:pl-64',
        )}
      >
        <Topbar />
        <main className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="ui-page-enter min-w-0" key={location.pathname}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
