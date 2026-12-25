import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom';
import { Award, Check, Flag, Home, Shield } from 'lucide-react';
import Lenis from 'lenis';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { BackgroundShapes } from '../components/ui/BackgroundShapes';
import { Logo } from '../components/ui/Logo';
import type { User } from '../features/auth/api';
import { EditProfileSheet } from '../features/profile/components/EditProfileSheet';
import { useAutoCheckin } from '../features/rewards/hooks';
import { MobileBottomNav } from './MobileBottomNav';
import { ScrollControlContext } from './scrollContext';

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
  { to: '/dashboard', label: 'Journal', icon: Home },
  { to: '/today', label: 'Today', icon: Check },
  { to: '/goals', label: 'Goals', icon: Flag },
  { to: '/quit', label: 'Let go', icon: Shield },
  { to: '/honor', label: 'Honor Wall', icon: Award },
] as const;

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <div className="font-ui text-xs font-bold text-forest-muted">{eyebrow}</div>
        )}
        <h1 className="m-0 mt-1.5 font-serif text-[44px] min-[900px]:text-[64px] leading-[1.02] text-forest">
          {title}
        </h1>
        {subtitle && (
          <p className="m-0 mt-2.5 max-w-[440px] text-[15px] leading-[1.55] text-forest-body">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function AppLayout() {
  useAutoCheckin();
  const user = useOutletContext<{ user: User }>().user;
  const { pathname } = useLocation();
  const reducedMotion = Boolean(useReducedMotion());
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const lockCountRef = useRef(0);

  const [profileOpen, setProfileOpen] = useState(false);
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 900px)').matches : true,
  );

  const { scrollY } = useScroll({ container: scrollRef });
  const headerBackdropOpacity = useTransform(scrollY, [0, 36], [0, 1]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = (e: MediaQueryListEvent) => setWide(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const wrapper = scrollRef.current;
    const content = contentRef.current;
    if (!wrapper || !content || reducedMotion) return;

    const lenis = new Lenis({
      wrapper,
      content,
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
    scrollRef.current?.scrollTo(0, 0);
  }, [pathname]);

  const lockScroll = useCallback(() => {
    lockCountRef.current += 1;
    if (lockCountRef.current === 1) {
      lenisRef.current?.stop();
      if (scrollRef.current) {
        scrollRef.current.style.overflowY = 'hidden';
      }
    }
  }, []);

  const unlockScroll = useCallback(() => {
    lockCountRef.current = Math.max(0, lockCountRef.current - 1);
    if (lockCountRef.current === 0) {
      if (scrollRef.current) {
        scrollRef.current.style.overflowY = '';
      }
      lenisRef.current?.start();
    }
  }, []);

  const scrollControl = useMemo(
    () => ({ lockScroll, unlockScroll }),
    [lockScroll, unlockScroll],
  );

  const initial = (user.display_name.trim()[0] ?? 'U').toUpperCase();

  return (
    <ScrollControlContext.Provider value={scrollControl}>
      <div className="relative w-full h-[100dvh] overflow-hidden sage-bg text-forest">
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto overflow-x-clip page-scroll-no-bar"
        >
          <div
            ref={contentRef}
            className="relative min-h-full px-4 pt-3 pb-[calc(104px+env(safe-area-inset-bottom))] min-[900px]:px-10 min-[900px]:pt-4 min-[900px]:pb-12"
          >
            <BackgroundShapes scrollRef={scrollRef} enableParallax={wide} />

            {/* Sticky Top bar: Brand + (Web Nav) + Avatar */}
            <div className="sticky top-0 z-20 -mx-4 px-4 py-2 min-[900px]:-mx-10 min-[900px]:px-10 min-[900px]:py-2.5 mb-2 min-[900px]:mb-4">
              <motion.div
                aria-hidden="true"
                style={{ opacity: headerBackdropOpacity }}
                className="pointer-events-none absolute inset-0 bg-sage/85 backdrop-blur-sm border-b border-border/60"
              />
              <div className="relative max-w-[1180px] mx-auto flex items-center gap-3">
                <div className="flex items-center gap-2.5 mr-auto">
                  <Logo size={wide ? 40 : 34} />
                  <span className="font-ui font-extrabold text-[19px] min-[900px]:text-[22px] text-forest">
                    Locked In
                  </span>
                </div>

                {wide && (
                  <nav
                    aria-label="Main"
                    className="flex items-center gap-1 bg-forest rounded-full p-1.5"
                  >
                    {TABS.map((tab) => {
                      const Icon = tab.icon;
                      return (
                        <NavLink
                          key={tab.to}
                          to={tab.to}
                          className={({ isActive }) =>
                            [
                              'min-h-[48px] rounded-full px-3.5 flex items-center justify-center gap-2 font-ui text-xs font-bold no-underline transition-colors',
                              isActive
                                ? 'bg-champagne text-forest'
                                : 'bg-transparent text-ivory hover:text-champagne',
                            ].join(' ')
                          }
                        >
                          <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                          <span>{tab.label}</span>
                        </NavLink>
                      );
                    })}
                  </nav>
                )}

                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  aria-label="Edit profile"
                  className="w-11 h-11 min-[900px]:w-[52px] min-[900px]:h-[52px] border-0 rounded-full bg-champagne text-forest font-ui font-extrabold text-sm cursor-pointer active:scale-92 transition-transform"
                >
                  {initial}
                </button>
              </div>
            </div>

            <div className="relative max-w-[1180px] mx-auto flex flex-col gap-4 min-[900px]:gap-[26px]">
              <Outlet context={{ user, openProfile: () => setProfileOpen(true), wide }} />
            </div>
          </div>
        </div>

        {/* Mobile floating bottom pill nav */}
        {!wide && <MobileBottomNav />}

        <EditProfileSheet
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          user={user}
        />
      </div>
    </ScrollControlContext.Provider>
  );
}
