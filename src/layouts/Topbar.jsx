import {
  Bell,
  ChevronDown,
  Command,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  UserRound,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { canAccessPath, getCurrentRoleId } from '@/constants/roleAccess';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { demoUser } from '@/data/mock/demoData';
import { navigationItems } from '@/constants/navigation';
import { useThemeStore } from '@/store/useThemeStore';
import { useUiStore } from '@/store/useUiStore';

function findCurrentNavigation(pathname) {
  return (
    navigationItems
      .filter(
        (item) =>
          item.path === pathname || pathname.startsWith(`${item.path}/`),
      )
      .sort((first, second) => second.path.length - first.path.length)[0] ??
    navigationItems[0]
  );
}

function getDisplayName(email, fallbackName) {
  const nameParts = email
    ?.split('@')[0]
    .replace(/[._+-]+/g, ' ')
    .replace(/\d+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!nameParts?.length) return fallbackName;
  return nameParts
    .map((part) => `${part[0].toUpperCase()}${part.slice(1)}`)
    .join(' ');
}

export function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentNavigation = findCurrentNavigation(location.pathname);
  const roleId = getCurrentRoleId();
  const storedRole = window.sessionStorage.getItem('hpm-role-label') ?? window.localStorage.getItem('hpm-role-label');
  const storedEmail = window.sessionStorage.getItem('hpm-user-email') ?? window.localStorage.getItem('hpm-user-email');
  const currentUser = {
    ...demoUser,
    name: getDisplayName(storedEmail, demoUser.name),
    role: storedRole || demoUser.role,
    email: storedEmail || demoUser.email,
  };
  const initials = currentUser.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen,
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/80 bg-card/90 px-4 shadow-[0_1px_0_rgba(15,23,42,0.02)] backdrop-blur-xl sm:px-6">
      <Button
        aria-label="Open navigation"
        className="lg:hidden"
        onClick={() => setMobileSidebarOpen(true)}
        size="icon"
        variant="ghost"
      >
        <Menu />
      </Button>

      <div className="hidden min-w-0 md:block">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>Workspace</span>
          <span>/</span>
          <span className="font-medium text-foreground">
            {currentNavigation.title}
          </span>
        </div>
        <p className="truncate text-sm font-semibold md:hidden">{currentNavigation.title}</p>
        <p className="mt-0.5 truncate text-sm font-semibold">
          {currentNavigation.title}
        </p>
      </div>

      <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
        <button
          className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-input bg-background/70 px-3 text-left text-sm text-muted-foreground shadow-xs transition-[border-color,background-color,box-shadow] hover:border-slate-400/60 hover:bg-background focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 md:flex xl:w-72 dark:hover:border-slate-500/60"
          onClick={() => toast.info('Global search is ready for data integration.')}
          type="button"
        >
          <Search className="size-4" />
          <span className="flex-1">Search anything...</span>
          <span className="flex items-center gap-0.5 rounded border border-border bg-card px-1.5 py-0.5 text-[10px]">
            <Command className="size-2.5" />K
          </span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label="Notifications"
              className="relative"
              size="icon"
              variant="ghost"
            >
              <Bell />
              <span className="absolute right-2 top-2 size-2 rounded-full border-2 border-card bg-primary">
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/50" />
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="px-3 py-5 text-center text-sm text-muted-foreground">
              Demo notifications will appear here.
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link className="justify-center text-primary" to="/notifications">
                View all notifications
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          onClick={toggleTheme}
          size="icon"
          variant="ghost"
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-2 rounded-lg p-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              type="button"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20">
                {initials}
              </span>
              <span className="hidden lg:block">
                <span className="block max-w-28 truncate text-sm font-medium">
                  {currentUser.name}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {currentUser.role}
                </span>
              </span>
              <ChevronDown className="hidden size-3.5 text-muted-foreground lg:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56">
            <DropdownMenuLabel>
              <span className="block text-sm font-medium text-foreground">
                {currentUser.name}
              </span>
              <span className="mt-0.5 block font-normal">{currentUser.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {roleId === 'resident' ? (
              <DropdownMenuItem asChild>
                <Link to="/resident-portal">
                  <UserRound className="size-4" />
                  My Portal
                </Link>
              </DropdownMenuItem>
            ) : canAccessPath(roleId, '/settings') ? (
              <DropdownMenuItem asChild>
                <Link to="/settings">
                  <UserRound className="size-4" />
                  Profile
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={() => {
                window.sessionStorage.removeItem('hpm-auth');
                window.sessionStorage.removeItem('hpm-role');
                window.sessionStorage.removeItem('hpm-role-label');
                window.sessionStorage.removeItem('hpm-user-email');
                window.localStorage.removeItem('hpm-auth');
                window.localStorage.removeItem('hpm-role');
                window.localStorage.removeItem('hpm-role-label');
                window.localStorage.removeItem('hpm-user-email');
                navigate('/login', { replace: true });
              }}
            >
              <LogOut className="size-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

    </header>
  );
}
