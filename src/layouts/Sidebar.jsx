import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { appMeta } from '@/constants/app';
import { navigationItems } from '@/constants/navigation';
import hpmIconUrl from '@/assets/hpm-icon.svg';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/Tooltip';
import { useUiStore } from '@/store/useUiStore';
import { cn } from '@/utils/cn';

function Brand({ collapsed = false }) {
  return (
    <div className={cn('flex h-16 items-center border-b border-border px-4', collapsed && 'justify-center')}>
      <img
        alt=""
        className="h-9 w-11 shrink-0"
        height="36"
        src={hpmIconUrl}
        width="44"
      />
      {!collapsed ? (
        <div className="ml-3 min-w-0">
          <p className="truncate text-sm font-extrabold tracking-[0.16em]">{appMeta.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {appMeta.productName}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function SidebarNav({ collapsed, onNavigate }) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      {navigationItems.map((item) => {
        const Icon = item.icon;
        const link = (
          <NavLink
            aria-label={collapsed ? item.title : undefined}
            className={({ isActive }) =>
              cn(
                'group flex h-10 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                collapsed && 'justify-center px-0',
                isActive && 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
              )
            }
            end={item.path === '/'}
            key={item.path}
            onClick={onNavigate}
            to={item.path}
          >
            <Icon className="size-[18px] shrink-0" />
            {!collapsed ? (
              <>
                <span className="ml-3 min-w-0 flex-1 truncate">{item.title}</span>
                {item.badge ? (
                  <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    {item.badge}
                  </span>
                ) : null}
              </>
            ) : null}
          </NavLink>
        );

        if (!collapsed) {
          return link;
        }

        return (
          <Tooltip key={item.path}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{item.title}</TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const mobileOpen = useUiStore((state) => state.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen,
  );

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-border bg-card transition-[width] duration-200 lg:flex lg:flex-col',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <Brand collapsed={collapsed} />
        <SidebarNav collapsed={collapsed} />
        <button
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="mx-3 mb-4 flex h-9 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={toggleSidebar}
          type="button"
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
      </aside>

      <div
        aria-hidden={!mobileOpen}
        className={cn(
          'fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] transition-opacity lg:hidden',
          mobileOpen ? 'visible opacity-100' : 'invisible opacity-0',
        )}
        onClick={() => setMobileSidebarOpen(false)}
      />
      <aside
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
        inert={mobileOpen ? undefined : ''}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[min(20rem,85vw)] flex-col border-r border-border bg-card shadow-2xl transition-transform duration-200 lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="relative">
          <Brand />
          <button
            aria-label="Close navigation"
            className="absolute right-3 top-4 rounded-lg p-2 text-muted-foreground hover:bg-muted"
            onClick={() => setMobileSidebarOpen(false)}
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>
        <SidebarNav
          collapsed={false}
          onNavigate={() => setMobileSidebarOpen(false)}
        />
      </aside>
    </TooltipProvider>
  );
}
