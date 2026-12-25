import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { getAppDay } from '../domain/day';
import { isHabitScheduledOn } from '../domain/streak';
import { useHabitLogs, useHabits } from '../features/routines/hooks';

const GLOW_STORAGE_KEY = 'lockedin.bottomNavGlowDay';

const NAV_TABS = [
  { to: '/dashboard', label: 'Journal', kind: 'dashboard' },
  { to: '/today', label: 'Today', kind: 'today' },
  { to: '/goals', label: 'Goals', kind: 'goals' },
  { to: '/quit', label: 'Let go', kind: 'quit' },
  { to: '/honor', label: 'Honor Wall', kind: 'honor' },
] as const;

type TabKind = (typeof NAV_TABS)[number]['kind'];

function readGlowDay(): string | null {
  try {
    return window.localStorage.getItem(GLOW_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeGlowDay(day: string): void {
  try {
    window.localStorage.setItem(GLOW_STORAGE_KEY, day);
  } catch {
    // ignore storage errors
  }
}

function TabIcon({
  kind,
  active,
  reducedMotion,
  todayDone,
  todayTotal,
  glowRing,
}: {
  kind: TabKind;
  active: boolean;
  reducedMotion: boolean;
  todayDone: number;
  todayTotal: number;
  glowRing: boolean;
}) {
  if (kind === 'dashboard') {
    // Bars rise from the bottom when active
    const bars = [
      { x: 4, y: 12, h: 8, delay: 0 },
      { x: 10.5, y: 6, h: 14, delay: 0.05 },
      { x: 17, y: 9, h: 11, delay: 0.1 },
    ];
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {bars.map((bar, idx) => (
          <motion.rect
            key={`${idx}-${active ? 'a' : 'i'}`}
            x={bar.x}
            y={bar.y}
            width="3"
            height={bar.h}
            rx="1.5"
            fill="currentColor"
            style={{ transformOrigin: `${bar.x + 1.5}px 20px` }}
            initial={
              active && !reducedMotion
                ? { scaleY: 0.25, opacity: 0.4 }
                : { scaleY: 1, opacity: 1 }
            }
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{
              duration: reducedMotion ? 0.2 : 0.26,
              delay: active && !reducedMotion ? bar.delay : 0,
              ease: 'easeOut',
            }}
          />
        ))}
      </svg>
    );
  }

  if (kind === 'goals') {
    // Target rings fill from outside to centre when active
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <motion.circle
          key={`outer-${active ? 'a' : 'i'}`}
          cx="12"
          cy="12"
          r="9"
          pathLength={1}
          strokeDasharray={1}
          stroke="currentColor"
          strokeWidth="2"
          initial={
            active && !reducedMotion
              ? { strokeDashoffset: 0.85, opacity: 0.4 }
              : { strokeDashoffset: 0, opacity: 1 }
          }
          animate={{ strokeDashoffset: 0, opacity: 1 }}
          transition={{ duration: reducedMotion ? 0.2 : 0.24, ease: 'easeOut' }}
        />
        <motion.circle
          key={`mid-${active ? 'a' : 'i'}`}
          cx="12"
          cy="12"
          r="5"
          stroke="currentColor"
          strokeWidth="2"
          initial={
            active && !reducedMotion
              ? { scale: 0.6, opacity: 0 }
              : { scale: 1, opacity: 1 }
          }
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            duration: reducedMotion ? 0.2 : 0.22,
            delay: active && !reducedMotion ? 0.06 : 0,
            ease: 'easeOut',
          }}
        />
        <motion.circle
          key={`dot-${active ? 'a' : 'i'}`}
          cx="12"
          cy="12"
          r="1.75"
          fill="currentColor"
          initial={
            active && !reducedMotion
              ? { scale: 0, opacity: 0 }
              : { scale: 1, opacity: 1 }
          }
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            duration: reducedMotion ? 0.2 : 0.2,
            delay: active && !reducedMotion ? 0.12 : 0,
            ease: 'easeOut',
          }}
        />
      </svg>
    );
  }

  if (kind === 'quit') {
    // Lock shackle clicks shut when active
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <motion.path
          key={`shackle-${active ? 'a' : 'i'}`}
          d="M8 11V7.5a4 4 0 0 1 8 0V11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          initial={
            active && !reducedMotion
              ? { y: -2.5, opacity: 0.7 }
              : { y: 0, opacity: 1 }
          }
          animate={{ y: 0, opacity: 1 }}
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : { type: 'spring', stiffness: 520, damping: 24 }
          }
        />
        <rect
          x="5"
          y="11"
          width="14"
          height="9.5"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (kind === 'honor') {
    // Medal / Honor Wall icon with subtle rise when active
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <motion.circle
          key={`medal-${active ? 'a' : 'i'}`}
          cx="12"
          cy="9"
          r="5.5"
          stroke="currentColor"
          strokeWidth="2"
          initial={
            active && !reducedMotion
              ? { scale: 0.78, opacity: 0.5 }
              : { scale: 1, opacity: 1 }
          }
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        />
        <path
          d="M9 14l-1.5 6.5L12 18l4.5 2.5L15 14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Today tab: progress ring around Today icon; turns into a lock when allDone
  const hasRoutines = todayTotal > 0;
  const allDone = hasRoutines && todayDone >= todayTotal;
  const progress = hasRoutines ? Math.min(1, Math.max(0, todayDone / todayTotal)) : 0;

  return (
    <span className="relative inline-flex items-center justify-center w-8 h-8 shrink-0">
      {hasRoutines && (
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 -rotate-90"
        >
          <circle
            cx="16"
            cy="16"
            r="13.5"
            stroke="currentColor"
            strokeOpacity={0.22}
            strokeWidth="2.2"
          />
          <motion.circle
            cx="16"
            cy="16"
            r="13.5"
            pathLength={1}
            strokeDasharray={1}
            stroke={allDone ? 'var(--color-champagne)' : 'currentColor'}
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={false}
            animate={{ strokeDashoffset: 1 - progress }}
            transition={{ duration: reducedMotion ? 0.2 : 0.28, ease: 'easeOut' }}
          />
          {glowRing && !reducedMotion && (
            <motion.circle
              cx="16"
              cy="16"
              r="13.5"
              stroke="var(--color-champagne)"
              strokeWidth="3.5"
              initial={{ opacity: 0.85, scale: 1 }}
              animate={{ opacity: 0, scale: 1.28 }}
              style={{ transformOrigin: '16px 16px' }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
          )}
        </svg>
      )}

      {allDone ? (
        <motion.svg
          key="today-lock"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          initial={reducedMotion ? { opacity: 0 } : { scale: 0.75, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          <path
            d="M8 11V7.5a4 4 0 0 1 8 0V11"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect
            x="5"
            y="11"
            width="14"
            height="9.5"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="2.2"
          />
        </motion.svg>
      ) : (
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <motion.path
            key={`check-${active ? 'a' : 'i'}`}
            d="M5 12.5l4.5 4.5L19 7.5"
            pathLength={1}
            strokeDasharray={1}
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={
              active && !reducedMotion
                ? { strokeDashoffset: 1, opacity: 0.4 }
                : { strokeDashoffset: 0, opacity: 1 }
            }
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{ duration: reducedMotion ? 0.2 : 0.28, ease: 'easeOut' }}
          />
        </svg>
      )}
    </span>
  );
}

export function MobileBottomNav() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { pathname } = useLocation();
  const today = getAppDay();

  const { data: habits = [] } = useHabits();
  const { data: logs = [] } = useHabitLogs();

  const { todayDone, todayTotal } = useMemo(() => {
    const scheduled = habits.filter((h) => isHabitScheduledOn(h, today));
    const doneIds = new Set(
      logs
        .filter((l) => l.log_date === today && l.status === 'done')
        .map((l) => l.habit_id),
    );
    const done = scheduled.filter((h) => doneIds.has(h.id)).length;
    return { todayDone: done, todayTotal: scheduled.length };
  }, [habits, logs, today]);

  const allDone = todayTotal > 0 && todayDone >= todayTotal;
  const prevAllDoneRef = useRef<boolean>(allDone);
  const [glowRing, setGlowRing] = useState(false);

  useEffect(() => {
    const wasAllDone = prevAllDoneRef.current;
    prevAllDoneRef.current = allDone;

    if (allDone && !wasAllDone && readGlowDay() !== today) {
      writeGlowDay(today);
      setGlowRing(true);
      const t = window.setTimeout(() => setGlowRing(false), 400);
      return () => window.clearTimeout(t);
    }
    if (!allDone && glowRing) {
      setGlowRing(false);
    }
    return undefined;
  }, [allDone, today, glowRing]);

  function handleTabClick(targetPath: string) {
    if (pathname !== targetPath) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
    }
  }

  return (
    <nav
      aria-label="Main"
      className="fixed left-3.5 right-3.5 bottom-[max(14px,env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-1 bg-forest rounded-full p-[7px] shadow-[0_16px_34px_rgba(52,67,51,0.35)]"
    >
      {NAV_TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          aria-label={tab.label}
          onClick={() => handleTabClick(tab.to)}
          className={({ isActive }) =>
            [
              'relative min-w-[44px] min-h-[52px] rounded-full px-2.5 flex items-center justify-center font-ui text-xs font-bold no-underline transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-gold',
              isActive ? 'flex-1 text-ivory' : 'shrink-0 text-ivory/80 hover:text-ivory',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  aria-hidden="true"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.2 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  className="absolute inset-0 rounded-full bg-olive"
                />
              )}

              <motion.span
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                className="relative z-10 flex items-center justify-center gap-1.5"
              >
                <TabIcon
                  kind={tab.kind}
                  active={isActive}
                  reducedMotion={prefersReducedMotion}
                  todayDone={todayDone}
                  todayTotal={todayTotal}
                  glowRing={glowRing}
                />
                {isActive && (
                  <motion.span
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.86, x: -4 }
                    }
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="whitespace-nowrap"
                  >
                    {tab.label}
                  </motion.span>
                )}
              </motion.span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
