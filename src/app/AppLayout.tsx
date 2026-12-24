import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { Check, Flame, Flag, LayoutGrid, Moon, ShieldBan, Sun } from 'lucide-react';
import { BackgroundShapes } from '../components/ui/BackgroundShapes';
import { formatAppDayHeading, getAppDay } from '../domain/day';
import { useLogout } from '../features/auth/hooks';
import type { User } from '../features/auth/api';
import { EditProfileSheet } from '../features/profile/components/EditProfileSheet';
import { useAutoCheckin } from '../features/rewards/hooks';
import { useTheme } from '../lib/theme';

export interface AppOutletContext {
  user: User;
  openProfile: () => void;
  wide: boolean;
}

export function useAppUser(): User {
  return useOutletContext<AppOutletContext>().user;
}

export function useAppLayout() {
  return useOutletContext<AppOutletContext>();
}

const TABS = [
  { to: '/dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: LayoutGrid },
  { to: '/today', label: 'Today', mobileLabel: 'Today', icon: Check },
  { to: '/goals', label: 'Goals', mobileLabel: 'Goals', icon: Flag },
  { to: '/quit', label: 'Quit habits', mobileLabel: 'Quit', icon: ShieldBan },
] as const;

export function PageHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  const { user, openProfile, wide } = useAppLayout();
  const { theme, toggleTheme } = useTheme();
  const dateLabel = formatAppDayHeading(getAppDay());
  const initial = (user.display_name.trim()[0] ?? 'U').toUpperCase();

  return (
    <header className="flex justify-between items-center gap-2.5">
      <div className="min-w-0">
        <div className="text-[12px] font-bold text-[var(--mut)]">{dateLabel}</div>
        <h1 className="m-0 mt-0.5 text-[23px] min-[900px]:text-[30px] font-extrabold tracking-[-0.5px] text-[var(--ink)] truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-11 h-11 rounded-[14px] border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] flex items-center justify-center cursor-pointer active:scale-94 transition-transform"
        >
          {theme === 'dark' ? (
            <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
          ) : (
            <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
          )}
        </button>

        {action}

        {!wide && (
          <button
            type="button"
            onClick={openProfile}
            aria-label="Edit profile"
            className="w-11 h-11 rounded-full border-0 bg-[linear-gradient(135deg,#F2A94B,#E58A6F)] text-white font-extrabold cursor-pointer active:scale-94 transition-transform"
          >
            {initial}
          </button>
        )}
      </div>
    </header>
  );
}

export function AppLayout() {
  useAutoCheckin();
  const user = useOutletContext<{ user: User }>().user;
  const logout = useLogout();
  const { pathname } = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 900px)').matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = (e: MediaQueryListEvent) => setWide(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => pathname.startsWith(t.to)),
  );
  const initial = (user.display_name.trim()[0] ?? 'U').toUpperCase();

  return (
    <div className="relative w-full h-[100dvh] overflow-clip flex flex-col min-[900px]:flex-row bg-[var(--bg)] text-[var(--ink)]">
      <BackgroundShapes wide={wide} />

      {wide && (
        <nav
          aria-label="Main"
          className="relative z-10 w-[236px] flex-none bg-[var(--card)] border-r border-[var(--line)] px-4 py-[26px] flex flex-col gap-1"
        >
          <div className="flex items-center gap-2.5 font-extrabold text-[19px] mx-2 mb-[26px] text-[var(--ink)]">
            <span className="w-[34px] h-[34px] rounded-[11px] bg-[linear-gradient(135deg,#0E3E31,#2A8F70)] text-[#FFD37A] flex items-center justify-center">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </span>
            <span>Daily</span>
          </div>

          <div className="relative flex flex-col gap-1">
            <div
              aria-hidden="true"
              className="absolute left-0 right-0 top-0 h-[44px] rounded-[14px] bg-[var(--soft)] transition-transform duration-450 ease-[cubic-bezier(.34,1.4,.64,1)]"
              style={{ transform: `translateY(${activeIndex * 48}px)` }}
            />
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    [
                      'relative min-h-[44px] rounded-[14px] px-3.5 flex items-center gap-3 text-sm font-extrabold no-underline transition-colors',
                      isActive ? 'text-[var(--pri)]' : 'text-[var(--mut)] hover:text-[var(--ink)]',
                    ].join(' ')
                  }
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="mt-auto min-h-[44px] rounded-[14px] border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] font-extrabold text-sm flex items-center gap-2.5 text-left px-2.5 py-2 cursor-pointer active:scale-94 transition-transform"
          >
            <span className="w-[34px] h-[34px] rounded-full bg-[linear-gradient(135deg,#F2A94B,#E58A6F)] text-white flex items-center justify-center shrink-0">
              {initial}
            </span>
            <span className="min-w-0 truncate">{user.display_name}</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="min-h-[40px] border-0 bg-transparent text-[var(--mut)] hover:text-[var(--ink)] font-bold text-sm text-left px-3 cursor-pointer"
          >
            Sign out
          </button>
        </nav>
      )}

      <main className="relative z-10 flex-1 min-w-0 min-h-0 overflow-y-auto px-4 py-5 min-[900px]:px-[34px] min-[900px]:py-[30px]">
        <div className="max-w-[1080px] mx-auto flex flex-col gap-4">
          <Outlet context={{ user, openProfile: () => setProfileOpen(true), wide }} />
        </div>
      </main>

      {!wide && (
        <nav
          aria-label="Main"
          className="relative z-10 mx-[14px] mb-[14px] grid grid-cols-4 bg-[var(--card)] border border-[var(--line)] rounded-[26px] p-1.5 shadow-[0_14px_34px_rgba(23,45,37,0.18)]"
        >
          <div
            aria-hidden="true"
            className="absolute left-1.5 top-1.5 h-[52px] rounded-[20px] bg-[linear-gradient(135deg,#176B55,#2A8F70)] transition-transform duration-450 ease-[cubic-bezier(.34,1.4,.64,1)]"
            style={{
              width: 'calc((100% - 12px) / 4)',
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  [
                    'relative min-h-[52px] rounded-[20px] flex flex-col items-center justify-center gap-[3px] text-[11px] font-extrabold no-underline transition-colors',
                    isActive ? 'text-white' : 'text-[var(--mut)]',
                  ].join(' ')
                }
              >
                <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
                <span>{tab.mobileLabel}</span>
              </NavLink>
            );
          })}
        </nav>
      )}

      <EditProfileSheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
      />
    </div>
  );
}
