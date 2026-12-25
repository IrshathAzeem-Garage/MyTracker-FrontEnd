import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Logo } from '../../../components/ui/Logo';
import { useAppUser } from '../../../app/AppLayout';
import {
  addDays,
  formatAppDayHeading,
  formatShortDay,
  getAppDay,
  getDayOfYear,
  getIstGreeting,
} from '../../../domain/day';
import { computeGoalProgress } from '../../../domain/goals';
import {
  computeBestCheckinStreak,
  computeCheckinStreak,
  computeLevel,
  computePoints,
} from '../../../domain/points';
import {
  computeStreakAndHistory,
  getHeatmapLevel,
  isHabitScheduledOn,
  type Habit,
} from '../../../domain/streak';
import { useGoals } from '../../goals/hooks';
import { useQuits } from '../../quit/hooks';
import { useCheckins } from '../../rewards/hooks';
import { ReasonSheet } from '../../routines/components/ReasonSheet';
import { RoutineCard } from '../../routines/components/RoutineCard';
import { RoutineFormSheet } from '../../routines/components/RoutineFormSheet';
import { useHabitLogs, useHabits, useLogMutation } from '../../routines/hooks';

export function DashboardPage() {
  const reducedMotion = Boolean(useReducedMotion());
  const user = useAppUser();
  const today = getAppDay();
  const dayOfYear = getDayOfYear(today);
  const dateHeading = formatAppDayHeading(today);

  const [greeting, setGreeting] = useState(() => getIstGreeting(user.display_name));
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [missHabitId, setMissHabitId] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setGreeting(getIstGreeting(user.display_name));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [user.display_name]);

  const habitsQuery = useHabits();
  const logsQuery = useHabitLogs();
  const goalsQuery = useGoals();
  const quitsQuery = useQuits();
  const checkinsQuery = useCheckins();
  const logMutation = useLogMutation();

  const habits = habitsQuery.data ?? [];
  const logs = logsQuery.data ?? [];
  const goals = goalsQuery.data ?? [];
  const quits = quitsQuery.data ?? [];
  const checkins = checkinsQuery.data ?? [];

  const streakResult = useMemo(
    () => computeStreakAndHistory(habits, logs, today),
    [habits, logs, today],
  );

  const points = useMemo(
    () =>
      computePoints({
        checkins,
        logs,
        dayMap: streakResult.dayMap,
        goals,
        quits,
        today,
      }),
    [checkins, logs, streakResult.dayMap, goals, quits, today],
  );
  const levelInfo = useMemo(() => computeLevel(points), [points]);

  const logIndex = useMemo(() => {
    const map = new Map<string, (typeof logs)[number]>();
    for (const l of logs) map.set(`${l.habit_id}:${l.log_date}`, l);
    return map;
  }, [logs]);

  const scheduledToday = useMemo(
    () => habits.filter((h) => isHabitScheduledOn(h, today)),
    [habits, today],
  );
  const doneToday = scheduledToday.filter(
    (h) => logIndex.get(`${h.id}:${today}`)?.status === 'done',
  ).length;
  const totalToday = scheduledToday.length;
  const dayPct = totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 0;

  // Animated count-up for the hero percentage
  const [shownPct, setShownPct] = useState(0);
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShownPct(dayPct);
      return;
    }
    const timer = window.setInterval(() => {
      setShownPct((prev) => {
        if (prev === dayPct) return prev;
        const step = Math.min(3, Math.abs(dayPct - prev));
        return prev + Math.sign(dayPct - prev) * step;
      });
    }, 28);
    return () => window.clearInterval(timer);
  }, [dayPct]);

  const goalPct = useMemo(() => {
    if (goals.length === 0) return 0;
    const sum = goals.reduce((acc, g) => acc + computeGoalProgress(g, today).pct, 0);
    return Math.round(sum / goals.length);
  }, [goals, today]);

  const cleanTodayCount = useMemo(
    () => quits.filter((q) => !q.slips.some((s) => s.slip_date === today)).length,
    [quits, today],
  );
  const quitPct = quits.length > 0 ? Math.round((cleanTodayCount / quits.length) * 100) : 0;

  const loginStreak = useMemo(
    () => computeCheckinStreak(checkins, today),
    [checkins, today],
  );
  const bestLoginStreak = useMemo(
    () => computeBestCheckinStreak(checkins, today),
    [checkins, today],
  );

  // 14-day embers for login Streak card (today is the last one)
  const embers = useMemo(() => {
    const checkinSet = new Set(checkins);
    return Array.from({ length: 14 }, (_, i) => {
      const d = addDays(today, i - 13);
      const isToday = d === today;
      const checked = checkinSet.has(d);
      const h = 18 + ((i * 7) % 12) + (isToday ? 8 : 0);
      const w = Math.round(h * 0.7);
      const fill = checked ? 'var(--color-ember)' : 'var(--color-ember-dim)';
      const opacity = checked ? 1 : 0.25;
      return { date: d, w, h, fill, opacity };
    });
  }, [checkins, today]);

  // Weekly bars (last 7 days)
  const weekBars = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
    const hasAny = days.some((d) => (streakResult.dayMap[d]?.scheduled ?? 0) > 0);
    const items = days.map((d, idx) => {
      const s = streakResult.dayMap[d];
      const pct = s && s.scheduled > 0 ? Math.round((s.done / s.scheduled) * 100) : 0;
      const { label } = formatShortDay(d);
      const color =
        idx === 6
          ? 'var(--color-gold)'
          : pct >= 80
            ? 'var(--color-olive)'
            : 'var(--color-heatmap-2)';
      return { date: d, label: label[0] ?? label, pct, heightPct: Math.max(8, pct), color };
    });
    const avg = Math.round(items.reduce((sum, x) => sum + x.pct, 0) / 7);
    return { hasAny, items, avg };
  }, [today, streakResult.dayMap]);

  // 12-week heatmap (84 days)
  const heatmap = useMemo(() => {
    const shades = [
      'var(--color-heatmap-0)',
      'var(--color-heatmap-1)',
      'var(--color-heatmap-2)',
      'var(--color-heatmap-3)',
      'var(--color-heatmap-4)',
    ] as const;
    return Array.from({ length: 84 }, (_, i) => {
      const d = addDays(today, i - 83);
      const s = streakResult.dayMap[d];
      const lvl = s ? getHeatmapLevel(s.scheduled, s.done) : 0;
      const shadeIdx = lvl === 0 ? 0 : lvl === 1 ? 1 : lvl === 2 ? 3 : 4;
      return { date: d, color: shades[shadeIdx] };
    });
  }, [today, streakResult.dayMap]);

  // Reflections (top 4 miss reasons in last 30 days)
  const reflections = useMemo(() => {
    const cutoff = addDays(today, -29);
    const counts = new Map<string, number>();
    for (const l of logs) {
      if (l.status === 'missed' && l.miss_reason && l.log_date >= cutoff && l.log_date <= today) {
        counts.set(l.miss_reason, (counts.get(l.miss_reason) ?? 0) + 1);
      }
    }
    const sorted = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    const maxCount = Math.max(1, ...sorted.map((r) => r.count));
    return sorted.map((r) => ({ ...r, widthPct: Math.round((r.count / maxCount) * 100) }));
  }, [logs, today]);

  const isLoading =
    habitsQuery.isLoading || logsQuery.isLoading || goalsQuery.isLoading || quitsQuery.isLoading;
  const isError =
    habitsQuery.isError || logsQuery.isError || goalsQuery.isError || quitsQuery.isError;

  // Split greeting into "Good evening," and "Irshath."
  const commaIdx = greeting.indexOf(',');
  const greetingPrefix = commaIdx >= 0 ? greeting.slice(0, commaIdx + 1) : greeting;
  const greetingName = commaIdx >= 0 ? greeting.slice(commaIdx + 1).trim() : user.display_name;

  const subtitle =
    totalToday === 0
      ? 'Add a ritual to begin today’s page.'
      : doneToday === totalToday
        ? 'Every ritual kept. Today is a perfect page.'
        : `${totalToday - doneToday} small ${totalToday - doneToday === 1 ? 'ritual' : 'rituals'} left to finish today’s page.`;

  const r1 = 590.6 * (1 - dayPct / 100);
  const r2 = 471.2 * (1 - goalPct / 100);
  const r3 = 351.9 * (1 - quitPct / 100);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 min-[900px]:grid-cols-[11fr_9fr] gap-[18px]">
        <Card className="h-[320px] animate-pulse bg-light-sage">
          <span className="sr-only">Loading journal</span>
        </Card>
        <Card className="h-[320px] animate-pulse bg-light-sage">
          <span className="sr-only">Loading summary</span>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <div className="text-sm font-bold text-miss">
          Could not load your journal. Please try again.
        </div>
        <Button
          variant="outline"
          className="mt-3"
          onClick={() => {
            habitsQuery.refetch();
            logsQuery.refetch();
            goalsQuery.refetch();
            quitsQuery.refetch();
          }}
        >
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-[18px] min-w-0">
      {/* Top 2-column grid */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-[11fr_9fr] gap-[18px] items-start">
        {/* Left column: Greeting + Today's rituals */}
        <div className="flex flex-col gap-3.5 min-w-0">
          <motion.header
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <div className="font-ui text-xs font-bold text-forest-muted">
              {dateHeading} · Day {dayOfYear}
            </div>
            <h1 className="m-0 mt-1.5 font-serif text-[44px] min-[900px]:text-[64px] leading-[1.02] text-forest">
              {greetingPrefix}
              <br />
              <em className="text-olive-accent">{greetingName}.</em>
            </h1>
            <p className="m-0 mt-2.5 max-w-[420px] text-[15px] leading-[1.55] text-forest-body">
              {subtitle}
            </p>
          </motion.header>

          <div className="flex items-baseline justify-between gap-2 mt-2">
            <h2 className="m-0 font-serif text-[26px] text-forest">Today’s rituals</h2>
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => {
                setEditingHabit(null);
                setFormOpen(true);
              }}
            >
              Add routine
            </Button>
          </div>

          {scheduledToday.length === 0 ? (
            <Card className="text-center py-8 flex flex-col items-center gap-3">
              <div className="font-serif text-[22px] text-forest">No rituals scheduled today</div>
              <p className="m-0 text-sm text-forest-body max-w-[300px]">
                Add a daily ritual to start building your streak.
              </p>
              <Button
                onClick={() => {
                  setEditingHabit(null);
                  setFormOpen(true);
                }}
              >
                Add routine
              </Button>
            </Card>
          ) : (
            scheduledToday.map((habit) => {
              const current = logIndex.get(`${habit.id}:${today}`);
              return (
                <RoutineCard
                  key={habit.id}
                  habit={habit}
                  log={current}
                  onToggleDone={() =>
                    logMutation.mutate({
                      habitId: habit.id,
                      day: today,
                      status: current?.status === 'done' ? null : 'done',
                    })
                  }
                  onAskMiss={() => setMissHabitId(habit.id)}
                  onEdit={() => {
                    setEditingHabit(habit);
                    setFormOpen(true);
                  }}
                />
              );
            })
          )}
        </div>

        {/* Right column: Three rings + Streak card + Level card */}
        <div className="flex flex-col gap-4 min-w-0">
          {/* Three concentric rings */}
          <Card
            reveal={false}
            className="flex flex-wrap items-center justify-center gap-[22px]"
            style={{
              background: 'linear-gradient(145deg, var(--color-ivory), var(--color-light-sage))',
            }}
          >
            <div
              role="img"
              aria-label={`Routines ${dayPct} percent, goals ${goalPct} percent, clean habits ${quitPct} percent`}
              className="relative w-[210px] h-[210px] flex-none"
            >
              <svg
                width="210"
                height="210"
                viewBox="0 0 210 210"
                aria-hidden="true"
                className="-rotate-90"
                fill="none"
                strokeWidth="15"
                strokeLinecap="round"
              >
                <circle cx="105" cy="105" r="94" stroke="var(--color-ring-track)" />
                <circle cx="105" cy="105" r="75" stroke="var(--color-pale-champagne)" />
                <circle cx="105" cy="105" r="56" stroke="var(--color-ring-track)" />
                <circle
                  className="ring-anim"
                  cx="105"
                  cy="105"
                  r="94"
                  stroke="var(--color-olive)"
                  strokeDasharray="590.6"
                  strokeDashoffset={r1}
                />
                <circle
                  className="ring-anim"
                  cx="105"
                  cy="105"
                  r="75"
                  stroke="var(--color-gold)"
                  strokeDasharray="471.2"
                  strokeDashoffset={r2}
                />
                <circle
                  className="ring-anim"
                  cx="105"
                  cy="105"
                  r="56"
                  stroke="var(--color-forest)"
                  strokeDasharray="351.9"
                  strokeDashoffset={r3}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-serif text-[42px] leading-none text-forest">
                  {shownPct}%
                </div>
                <div className="font-ui text-[11px] font-bold text-forest-soft mt-1">
                  of today
                </div>
              </div>
            </div>

            <div className="font-ui flex flex-col gap-3 min-w-[110px]">
              <div className="flex gap-2.5 items-center">
                <span className="w-3 h-3 rounded-full bg-olive shrink-0" />
                <div>
                  <div className="text-xs font-bold text-forest-soft">Rituals</div>
                  <div className="text-base font-extrabold text-forest">
                    {doneToday} of {totalToday}
                  </div>
                </div>
              </div>
              <div className="flex gap-2.5 items-center">
                <span className="w-3 h-3 rounded-full bg-gold shrink-0" />
                <div>
                  <div className="text-xs font-bold text-forest-soft">Goals</div>
                  <div className="text-base font-extrabold text-forest">{goalPct}%</div>
                </div>
              </div>
              <div className="flex gap-2.5 items-center">
                <span className="w-3 h-3 rounded-full bg-forest shrink-0" />
                <div>
                  <div className="text-xs font-bold text-forest-soft">Clean habits</div>
                  <div className="text-base font-extrabold text-forest">
                    {cleanTodayCount} of {quits.length}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Streak card */}
          <Card lift reveal={false} className="text-forest">
            <div className="flex items-center gap-[18px]">
              <svg
                aria-hidden="true"
                width="78"
                height="92"
                viewBox="0 0 100 118"
                className="flex-none"
              >
                <path
                  className="flame-primary"
                  d="M50 6C58 30 84 40 84 72C84 96 68 112 50 112C32 112 16 96 16 72C16 56 24 46 34 36C34 50 40 58 47 58C58 44 42 28 50 6Z"
                  fill="var(--color-ember)"
                />
                <path
                  className="flame-secondary"
                  d="M50 6C58 30 84 40 84 72C84 96 68 112 50 112C32 112 16 96 16 72C16 56 24 46 34 36C34 50 40 58 47 58C58 44 42 28 50 6Z"
                  fill="var(--color-champagne)"
                  transform="translate(20 42) scale(.6)"
                />
                <ellipse cx="50" cy="96" rx="10" ry="13" fill="var(--color-ember-core)" />
              </svg>
              <div>
                <div className="font-serif text-[64px] leading-none text-forest">
                  {loginStreak}
                </div>
                <div className="font-ui text-[13px] font-bold text-forest-body">
                  {loginStreak === 1 ? 'day login streak' : 'days login streak'}
                </div>
              </div>
            </div>

            <div
              role="img"
              aria-label="Login streak flames for the last 14 days"
              className="flex items-end justify-between mt-[18px] h-10"
            >
              {embers.map((e) => (
                <svg
                  key={e.date}
                  width={e.w}
                  height={e.h}
                  viewBox="0 0 100 118"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  style={{ opacity: e.opacity }}
                >
                  <path
                    d="M50 6C58 30 84 40 84 72C84 96 68 112 50 112C32 112 16 96 16 72C16 56 24 46 34 36C34 50 40 58 47 58C58 44 42 28 50 6Z"
                    fill={e.fill}
                  />
                </svg>
              ))}
            </div>

            <div className="font-ui flex justify-between text-[11px] font-bold text-forest-muted mt-2.5">
              <span>
                Best: {bestLoginStreak} {bestLoginStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </Card>

          {/* Level card */}
          <Card
            lift
            reveal={false}
            className="flex items-center gap-4 border-champagne-border"
            style={{
              background:
                'linear-gradient(135deg, var(--color-pale-champagne), var(--color-champagne))',
            }}
          >
            <Logo size={72} />
            <div className="flex-1 min-w-0">
              <div className="font-serif text-[20px] text-forest">
                Level {levelInfo.level}
              </div>
              <div className="font-ui text-xs font-bold text-champagne-ink">
                {points.toLocaleString('en-IN')} points ·{' '}
                {levelInfo.pointsToNext.toLocaleString('en-IN')} to Level {levelInfo.level + 1}
              </div>
              {checkins.includes(today) && (
                <div className="font-ui text-[11px] font-bold text-forest mt-1">
                  Daily check-in +5
                </div>
              )}
              <div className="h-2 rounded-full bg-forest/15 mt-2.5 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-forest"
                  style={{ width: `${levelInfo.progressPct}%`, transformOrigin: 'left' }}
                  initial={reducedMotion ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut' }}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom 3-column grid: The week, Season of growth, Reflections */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-3 gap-[18px] items-start">
        {/* The week */}
        <Card lift>
          <div className="flex justify-between items-baseline gap-2 mb-4">
            <h2 className="m-0 font-serif text-[24px] text-forest">The week</h2>
            {weekBars.hasAny && (
              <span className="font-ui text-xs font-bold text-forest-soft">
                {weekBars.avg}% average
              </span>
            )}
          </div>
          {weekBars.hasAny ? (
            <div className="font-ui flex gap-1.5 justify-between">
              {weekBars.items.map((w, idx) => (
                <div key={w.date} className="flex-1 text-center">
                  <div className="h-24 flex items-end justify-center bg-light-sage rounded-full overflow-hidden">
                    <motion.div
                      className="w-full rounded-full"
                      style={{
                        height: `${w.heightPct}%`,
                        background: w.color,
                        transformOrigin: 'bottom',
                      }}
                      initial={reducedMotion ? false : { scaleY: 0, opacity: 0.4 }}
                      whileInView={{ scaleY: 1, opacity: 1 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { duration: 0.45, delay: idx * 0.04, ease: 'easeOut' }
                      }
                    />
                  </div>
                  <div className="text-[11px] font-bold text-forest-soft mt-1.5">{w.label}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-forest-soft">
              Log rituals to see your weekly bars.
            </div>
          )}
        </Card>

        {/* Season of growth (12-week olive heatmap) */}
        <Card lift>
          <div className="flex justify-between items-baseline gap-2 mb-4">
            <h2 className="m-0 font-serif text-[24px] text-forest">Season of growth</h2>
            <span className="font-ui text-xs font-bold text-forest-soft">12 weeks</span>
          </div>
          {habits.length === 0 ? (
            <div className="py-8 text-center text-sm text-forest-soft">
              Add a ritual to start your 12-week heatmap.
            </div>
          ) : (
            <>
              <div
                role="img"
                aria-label="Daily completion for the last 12 weeks"
                className="grid grid-flow-col gap-1"
                style={{
                  gridTemplateRows: 'repeat(7, 15px)',
                  gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                }}
              >
                {heatmap.map((cell, idx) => (
                  <motion.div
                    key={cell.date}
                    title={cell.date}
                    className="rounded-[5px]"
                    style={{ background: cell.color }}
                    initial={reducedMotion ? false : { opacity: 0, scale: 0.65 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : {
                            duration: 0.28,
                            delay: Math.floor(idx / 7) * 0.025,
                            ease: 'easeOut',
                          }
                    }
                  />
                ))}
              </div>
              <div className="font-ui flex items-center justify-end gap-1 text-[11px] font-bold text-forest-soft mt-3">
                <span>Less</span>
                {[
                  'var(--color-heatmap-0)',
                  'var(--color-heatmap-1)',
                  'var(--color-heatmap-2)',
                  'var(--color-heatmap-3)',
                  'var(--color-heatmap-4)',
                ].map((c, idx) => (
                  <span
                    key={idx}
                    className="w-3 h-3 rounded-[4px]"
                    style={{ background: c }}
                  />
                ))}
                <span>More</span>
              </div>
            </>
          )}
        </Card>

        {/* Reflections (Why you missed) */}
        <Card lift>
          <div className="flex justify-between items-baseline gap-2 mb-4">
            <h2 className="m-0 font-serif text-[24px] text-forest">Reflections</h2>
            <span className="font-ui text-xs font-bold text-forest-soft">Why you missed</span>
          </div>
          {reflections.length === 0 ? (
            <div className="py-8 text-center text-sm text-forest-soft">
              No missed rituals in the last 30 days.
            </div>
          ) : (
            reflections.map((r) => (
              <div
                key={r.name}
                className="font-ui flex items-center gap-2.5 mb-2.5 last:mb-0 text-xs font-bold text-forest"
              >
                <span className="w-[76px] truncate">{r.name}</span>
                <div className="flex-1 h-2 rounded-full bg-light-sage overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: `${r.widthPct}%` }}
                  />
                </div>
                <span className="w-4 text-right">{r.count}</span>
              </div>
            ))
          )}
        </Card>
      </div>

      <RoutineFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        habit={editingHabit}
      />

      <ReasonSheet
        open={missHabitId !== null}
        kind="miss"
        onClose={() => setMissHabitId(null)}
        onSelect={(reason) => {
          if (!missHabitId) return;
          logMutation.mutate({
            habitId: missHabitId,
            day: today,
            status: 'missed',
            miss_reason: reason,
          });
          setMissHabitId(null);
        }}
      />
    </div>
  );
}
