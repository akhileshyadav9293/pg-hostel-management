import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';

import { appMeta } from '@/constants/app';
import { navigationItems } from '@/constants/navigation';
import { canAccessPath, getCurrentRoleId } from '@/constants/roleAccess';
import hpmIconUrl from '@/assets/hpm-icon.svg';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/Tooltip';
import { useUiStore } from '@/store/useUiStore';
import { cn } from '@/utils/cn';

function Brand({ collapsed = false, onToggle }) {
  return (
    <div className={cn('flex h-16 shrink-0 items-center border-b border-border px-4', collapsed ? 'justify-center gap-1 px-2' : 'gap-3')}>
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 ring-1 ring-primary/10', collapsed && 'size-8 rounded-lg')}>
        <img
          alt="HPM"
          className={cn('h-8 w-10', collapsed && 'h-6 w-7')}
          height="32"
          src={hpmIconUrl}
          width="40"
        />
      </span>
      {!collapsed ? (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold tracking-[0.16em]">{appMeta.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {appMeta.productName}
          </p>
        </div>
      ) : null}
      {onToggle ? (
        <button
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn(
            'ml-auto flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
            collapsed && 'ml-0 size-7',
          )}
          onClick={onToggle}
          type="button"
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
      ) : null}
    </div>
  );
}

function SidebarNav({ collapsed, onNavigate, roleId }) {
  const visibleItems = navigationItems.filter((item) =>
    canAccessPath(roleId, item.path),
  );

  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const link = (
          <NavLink
            aria-label={collapsed ? item.title : undefined}
            className={({ isActive }) =>
              cn(
                'ui-ai-nav-link group relative flex h-10 items-center overflow-hidden rounded-lg border border-transparent px-3 text-sm font-medium text-muted-foreground transition-[background-color,border-color,color,transform,box-shadow] duration-150 hover:bg-muted/70 hover:text-foreground active:scale-[0.99]',
                collapsed && 'justify-center px-0',
                isActive && 'border-primary/20 bg-primary/10 text-primary shadow-xs hover:bg-primary/15 hover:text-primary',
                collapsed && isActive && 'bg-primary/15 ring-1 ring-primary/25',
              )
            }
            end={item.path === '/'}
            key={item.path}
            onClick={onNavigate}
            to={item.path}
          >
            <Icon className="size-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105" />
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
  const roleId = getCurrentRoleId();
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const mobileOpen = useUiStore((state) => state.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen,
  );

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileSidebarOpen(false);
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, setMobileSidebarOpen]);

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'ui-ai-sidebar fixed inset-y-0 left-0 z-40 hidden border-r border-border bg-card shadow-[2px_0_12px_rgba(15,23,42,0.025)] transition-[width] duration-300 ease-out lg:flex lg:flex-col',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <Brand collapsed={collapsed} onToggle={toggleSidebar} />
        <SidebarNav collapsed={collapsed} roleId={roleId} />
        <div className={cn('mx-3 mb-2', collapsed && 'mx-2')}>
          <div
            className={cn(
              'ui-card-hover relative flex items-center gap-3 overflow-hidden rounded-xl border border-primary/15 bg-gradient-to-br from-primary/10 via-primary/[0.06] to-accent/10 p-3 shadow-sm shadow-primary/5',
              collapsed && 'justify-center p-2.5',
            )}
          >
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-500 text-primary-foreground shadow-md shadow-primary/25">
              <Sparkles className="size-4" />
              <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full border-2 border-card bg-emerald-500" />
            </span>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">Ready work space</p>
                <p className="truncate text-[10px] text-muted-foreground">Smart, connected operations</p>
              </div>
            ) : null}
          </div>
        </div>
        <div className={cn('border-t border-border px-3 py-3 text-center text-[10px] text-muted-foreground', collapsed && 'px-1')}>
          {collapsed ? `© ${new Date().getFullYear()}` : `© ${new Date().getFullYear()} HPM all rights reserved.`}
        </div>
      </aside>

      <div
        aria-hidden={!mobileOpen}
        className={cn(
          'fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[3px] transition-opacity duration-200 lg:hidden',
          mobileOpen ? 'visible opacity-100' : 'invisible opacity-0',
        )}
        onClick={() => setMobileSidebarOpen(false)}
      />
      <aside
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
        inert={mobileOpen ? undefined : ''}
        className={cn(
          'ui-ai-sidebar fixed inset-y-0 left-0 z-50 flex w-[min(20rem,85vw)] flex-col border-r border-border bg-card shadow-2xl transition-transform duration-300 ease-out lg:hidden',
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
          roleId={roleId}
        />
        <div className="border-t border-border px-4 py-3 text-center text-[10px] text-muted-foreground">
          © {new Date().getFullYear()} HPM
        </div>
      </aside>
    </TooltipProvider>
  );
}
