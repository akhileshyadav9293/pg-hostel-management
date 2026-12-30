import {
  ArrowRight,
  Activity,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import hpmIconUrl from '@/assets/hpm-icon.svg';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/utils/cn';
import { useThemeStore } from '@/store/useThemeStore';

const roles = [
  {
    id: 'property-admin',
    label: 'Property Admin',
    description: 'Full workspace access',
    icon: ShieldCheck,
  },
  {
    id: 'property-manager',
    label: 'Property Manager',
    description: 'Manage properties & residents',
    icon: Building2,
  },
  {
    id: 'staff',
    label: 'Staff',
    description: 'Daily operations access',
    icon: UsersRound,
  },
  {
    id: 'resident',
    label: 'Resident',
    description: 'Personal resident portal',
    icon: UserRound,
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const [role, setRole] = useState(roles[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);

  function handleSubmit(event) {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error('Enter your email and password to continue.');
      return;
    }

    const storage = remember ? window.localStorage : window.sessionStorage;
    const otherStorage = remember ? window.sessionStorage : window.localStorage;
    ['hpm-auth', 'hpm-role', 'hpm-role-label', 'hpm-user-email'].forEach((key) => {
      otherStorage.removeItem(key);
    });
    storage.setItem('hpm-auth', 'true');
    storage.setItem('hpm-role', role.id);
    storage.setItem('hpm-role-label', role.label);
    storage.setItem('hpm-user-email', email.trim());
    navigate('/', { replace: true });
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,hsl(var(--primary)/0.16),transparent_34%),radial-gradient(circle_at_88%_78%,hsl(var(--accent)/0.13),transparent_30%)]" />
      <div className="relative grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative isolate hidden min-h-dvh flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:flex xl:p-16">
          <img
            alt=""
            aria-hidden="true"
            className="login-hero-image pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-30"
            src="/property-images/bangalore-stay.svg"
          />
          <img
            alt=""
            aria-hidden="true"
            className="login-ai-art pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-90"
            src="/hero-ai-network.svg"
          />
          <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-slate-950/90 via-slate-950/65 to-indigo-950/80" />
          <div className="pointer-events-none absolute inset-0 z-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:44px_44px]" />
          <div className="relative z-10 flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <img alt="HPM" className="h-9 w-11" src={hpmIconUrl} />
            </span>
            <div>
              <p className="text-sm font-extrabold tracking-[0.18em]">HPM</p>
              <p className="text-xs text-slate-400">PG &amp; Hostel Management</p>
            </div>
          </div>

          <div className="relative z-10 max-w-xl py-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              One workspace. Every property.
            </span>
            <h1 className="mt-6 text-5xl font-bold leading-[1.08] tracking-tight xl:text-6xl">
              Manage stays,
              <br />
              <span className="text-indigo-400">without the chaos.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-400">
              Residents, rooms, payments, and operations in one calm, connected workspace.
            </p>
            <div className="mt-10 grid grid-cols-3 gap-3">
              {[
                { title: 'Properties', text: 'All locations', Icon: Building2 },
                { title: 'Operations', text: 'Live updates', Icon: Activity },
                { title: 'Residents', text: 'One portal', Icon: UsersRound },
              ].map(({ title, text, Icon }) => (
                <div
                  className="group rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.12] to-white/[0.03] p-4 shadow-[0_18px_36px_-28px_rgba(129,140,248,0.8)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-indigo-300/30 hover:from-indigo-400/15"
                  key={title}
                >
                  <span className="mb-4 flex size-9 items-center justify-center rounded-xl bg-white/10 text-indigo-200 ring-1 ring-white/10 transition-colors group-hover:bg-indigo-400/20">
                    <Icon className="size-4" />
                  </span>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-1 text-xs text-slate-400">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs text-slate-400">Secure role-based access for every team member.</p>
        </section>

        <section className="relative flex min-h-dvh items-center justify-center px-5 py-10 sm:px-10">
          <Button
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="absolute right-5 top-5"
            onClick={toggleTheme}
            size="icon"
            variant="ghost"
          >
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
          <div className="w-full max-w-lg">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/10">
                <img alt="HPM" className="h-8 w-10" src={hpmIconUrl} />
              </span>
              <div>
                <p className="text-sm font-extrabold tracking-[0.16em]">HPM</p>
                <p className="text-xs text-muted-foreground">PG &amp; Hostel Management</p>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 shadow-[0_24px_70px_-28px_rgba(15,23,42,.28)] sm:p-8">
              <div className="mb-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Welcome back</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight">Sign in to HPM</h2>
                <p className="mt-2 text-sm text-muted-foreground">Choose your role, then enter your workspace credentials.</p>
              </div>

              <fieldset>
                <legend className="mb-3 text-sm font-semibold">I am signing in as</legend>
                <div className="grid grid-cols-2 gap-2">
                  {roles.map((item) => {
                    const Icon = item.icon;
                    const selected = role.id === item.id;
                    return (
                      <label
                        className={cn(
                          'flex min-h-20 cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-[border-color,background-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm focus-within:ring-2 focus-within:ring-primary/40',
                          selected
                            ? 'border-primary bg-primary/8 shadow-sm ring-1 ring-primary/15'
                            : 'border-border bg-background/60',
                        )}
                        key={item.id}
                      >
                        <input
                          checked={selected}
                          className="sr-only"
                          name="role"
                          onChange={() => setRole(item)}
                          type="radio"
                          value={item.id}
                        />
                        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{item.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">{item.description}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit}>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Email address</span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      autoComplete="email"
                      className="pl-9"
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@company.com"
                      type="email"
                      value={email}
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Password</span>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      autoComplete="current-password"
                      className="px-9"
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                    />
                    <button
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      onClick={() => setShowPassword((value) => !value)}
                      type="button"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </label>

                <div className="flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <input checked={remember} className="size-4 accent-primary" onChange={(event) => setRemember(event.target.checked)} type="checkbox" />
                    Remember me
                  </label>
                  <button className="text-sm font-medium text-primary hover:underline" onClick={() => toast.info('Password reset is ready for backend integration.')} type="button">
                    Forgot password?
                  </button>
                </div>

                <Button className="h-11 w-full" size="lg" type="submit">
                  Sign in as {role.label}
                  <ArrowRight />
                </Button>
              </form>

              <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <KeyRound className="size-3.5" />
                {role.id === 'resident'
                  ? 'Resident demo: aarav.jain.1@resident.demo · any password'
                  : 'Demo access: use any email and password'}
              </div>
            </div>

            <div className="mt-6 space-y-2 text-center text-xs text-muted-foreground">
              <p>Protected by role-based access controls · HPM v1.0</p>
              <p>
                Powered by{' '}
                <a
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  href="https://www.batchcodetechnologies.com/"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Batchcode Technologies
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
