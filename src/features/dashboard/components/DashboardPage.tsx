import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Flame } from 'lucide-react';
import { PageHeader, useAppLayout } from '../../../app/AppLayout';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import {
  addDays,
  formatMonthTitle,
  formatShortDay,
  getAppDay,
  getIstGreeting,
  getMonthDays,
} from '../../../domain/day';
import { computeBadges } from '../../../domain/badges';
import { computeGoalProgress } from '../../../domain/goals';
import {
  computeCheckinStreak,
  computeLevel,
  computePoints,
  computeTodayPointsBreakdown,
} from '../../../domain/points';
import { computeQuitStats } from '../../../domain/quit';
import {
  computeStreakAndHistory,
  getHeatmapLevel,
  isHabitScheduledOn,
  type TimeOfDay,
} from '../../../domain/streak';
import { useGoals } from '../../goals/hooks';
import { useQuits } from '../../quit/hooks';
import { useCheckins } from '../../rewards/hooks';
import { ReasonSheet } from '../../routines/components/ReasonSheet';
import { getRoutineIconMeta } from '../../routines/icons';
import { useHabitLogs, useHabits, useLogMutation } from '../../routines/hooks';

const ORDER_WEIGHT: Record<TimeOfDay, number> = {
  morning: 0,
  day: 1,
  night: 2,
  anytime: 3,
};

function readPref(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePref(key: string, val: string) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

function buildSparkPath(values: number[], maxVal: number): string {
  const safeMax = Math.max(1, maxVal);
  return (
    'M' +
    values
      .map((v, i) => {
        const x = 3 + i * 14;
        const y = 37 - (v / safeMax) * 34;
        return `${x} ${y.toFixed(1)}`;
      })
      .join(' L')
  );
}

export function DashboardPage() {
  const { user, wide } = useAppLayout();
  const today = getAppDay();

  const habitsQuery = useHabits();
  const logsQuery = useHabitLogs();
  const goalsQuery = useGoals();
  const quitsQuery = useQuits();
  const checkinsQuery = useCheckins();
  const logMutation = useLogMutation();

  const [greeting, setGreeting] = useState(() => getIstGreeting(user.display_name));

  useEffect(() => {
    const update = () => setGreeting(getIstGreeting(user.display_name));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [user.display_name]);

  const [grow, setGrow] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 1
      : 0,
  );

  useEffect(() => {
    if (grow === 1) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 900);
      setGrow(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const [missHabitId, setMissHabitId] = useState<string | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [pickedQuitId, setPickedQuitId] = useState<string | null>(() =>
    readPref('daily.badgeQuitId'),
  );
  const [pickedHabitId, setPickedHabitId] = useState<string | null>(() =>
    readPref('daily.badgeHabitId'),
  );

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
  const checkinStreak = useMemo(
    () => computeCheckinStreak(checkins, today),
    [checkins, today],
  );

  const logIndex = useMemo(() => {
    const map = new Map<string, (typeof logs)[number]>();
    for (const l of logs) map.set(`${l.habit_id}:${l.log_date}`, l);
    return map;
  }, [logs]);

  // Today summary & Up Next
  const scheduledToday = useMemo(
    () => habits.filter((h) => isHabitScheduledOn(h, today)),
    [habits, today],
  );
  const doneToday = scheduledToday.filter(
    (h) => logIndex.get(`${h.id}:${today}`)?.status === 'done',
  ).length;
  const totalToday = scheduledToday.length;
  const dayPct = totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 0;
  const needToday = Math.ceil(totalToday * 0.8);
  const leftToday = Math.max(0, needToday - doneToday);

  const upNext = useMemo(() => {
    const pending = scheduledToday.filter(
      (h) => !logIndex.has(`${h.id}:${today}`),
    );
    pending.sort((a, b) => ORDER_WEIGHT[a.time_of_day] - ORDER_WEIGHT[b.time_of_day]);
    return pending[0] ?? null;
  }, [scheduledToday, logIndex, today]);

  // Last 7 days strip
  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)),
    [today],
  );

  // Weekly stats: last 7 days vs prior 7 days
  const weekStats = useMemo(() => {
    const sumRange = (startDelta: number) => {
      let scheduled = 0;
      let done = 0;
      let missed = 0;
      const dailyPct: number[] = [];
      const dailyDone: number[] = [];
      const dailyMissed: number[] = [];
      for (let i = 0; i < 7; i += 1) {
        const d = addDays(today, startDelta + i);
        const s = streakResult.dayMap[d];
        const sc = s?.scheduled ?? 0;
        const dn = s?.done ?? 0;
        const ms = s?.missed ?? 0;
        scheduled += sc;
        done += dn;
        missed += ms;
        dailyPct.push(sc > 0 ? Math.round((dn / sc) * 100) : 0);
        dailyDone.push(dn);
        dailyMissed.push(ms);
      }
      const pct = scheduled > 0 ? Math.round((done / scheduled) * 100) : 0;
      return { scheduled, done, missed, pct, dailyPct, dailyDone, dailyMissed };
    };
    const curr = sumRange(-6);
    const prev = sumRange(-13);
    return { curr, prev, hasPrior: prev.scheduled > 0 };
  }, [today, streakResult.dayMap]);

  // 14-day completion trend
  const trend14 = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
    const hasAny = days.some((d) => (streakResult.dayMap[d]?.scheduled ?? 0) > 0);
    const pointsArr = days.map((d, i) => {
      const s = streakResult.dayMap[d];
      const pct = s && s.scheduled > 0 ? Math.round((s.done / s.scheduled) * 100) : 0;
      const x = ((i * 280) / 13).toFixed(1);
      const y = (96 - pct * 0.9).toFixed(1);
      return `${x} ${y}`;
    });
    const lineD = 'M' + pointsArr.join(' L');
    const areaD = `${lineD} L280 100 L0 100 Z`;
    return { hasAny, lineD, areaD, startLabel: formatShortDay(days[0]!).dayNum };
  }, [today, streakResult.dayMap]);

  // Consistency over last 30 days
  const consistency = useMemo(() => {
    const activeHabits = habits.filter((h) => !h.archived_on);
    return activeHabits.slice(0, 6).map((h) => {
      let sched = 0;
      let done = 0;
      for (let i = 29; i >= 0; i -= 1) {
        const d = addDays(today, -i);
        if (!isHabitScheduledOn(h, d)) continue;
        const log = logIndex.get(`${h.id}:${d}`);
        if (d === today && log?.status !== 'done') continue;
        sched += 1;
        if (log?.status === 'done') done += 1;
      }
      const pct = sched > 0 ? Math.round((done / sched) * 100) : 0;
      return { habit: h, pct, meta: getRoutineIconMeta(h.icon) };
    });
  }, [habits, logIndex, today]);

  // 12-week heatmap (84 days)
  const heatmap = useMemo(() => {
    const shades = ['var(--sage)', '#A9D5C2', '#54A889', '#176B55'] as const;
    const labels = ['No routines done', 'Below 80%', '80–99%', '100%'] as const;
    return Array.from({ length: 84 }, (_, i) => {
      const d = addDays(today, i - 83);
      const s = streakResult.dayMap[d];
      const lvl = s ? getHeatmapLevel(s.scheduled, s.done) : 0;
      return { date: d, color: shades[lvl], title: `${d}: ${labels[lvl]}` };
    });
  }, [today, streakResult.dayMap]);

  // Month calendar
  const calendarMonth = useMemo(() => {
    const [y = 2026, m = 1] = today.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + monthOffset, 1));
    const cy = dt.getUTCFullYear();
    const cm = dt.getUTCMonth();
    const days = getMonthDays(cy, cm);
    return {
      title: formatMonthTitle(cy, cm),
      days: days.map((d, idx) => {
        const num = idx + 1;
        if (d >= today) {
          return { date: d, num, bg: 'var(--soft)', fg: 'var(--mut)' };
        }
        const s = streakResult.dayMap[d];
        if (!s || s.status === 'none') {
          return { date: d, num, bg: 'var(--soft)', fg: 'var(--mut)' };
        }
        if (s.status === 'missed') {
          return { date: d, num, bg: '#C65B5533', fg: '#C65B55' };
        }
        return { date: d, num, bg: '#2A8F7040', fg: 'var(--ink)' };
      }),
    };
  }, [today, monthOffset, streakResult.dayMap]);

  // Why you miss (last 30 days, top 5)
  const whyMiss = useMemo(() => {
    const cutoff = addDays(today, -29);
    const counts = new Map<string, number>();
    for (const l of logs) {
      if (l.status === 'missed' && l.miss_reason && l.log_date >= cutoff && l.log_date <= today) {
        counts.set(l.miss_reason, (counts.get(l.miss_reason) ?? 0) + 1);
      }
    }
    const sorted = Array.from(counts.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const maxCount = Math.max(1, ...sorted.map((r) => r.count));
    return sorted.map((r) => ({ ...r, widthPct: Math.round((r.count / maxCount) * 100) }));
  }, [logs, today]);

  const todayBreakdown = useMemo(
    () =>
      computeTodayPointsBreakdown({
        checkins,
        checkinStreak,
        doneToday,
        scheduledToday: totalToday,
        goals,
        quits,
        today,
      }),
    [checkins, checkinStreak, doneToday, totalToday, goals, quits, today],
  );

  const streakUp = Math.round(streakResult.streak * grow);
  const pointsUp = Math.round(points * grow);

  // Badges
  const badges = useMemo(
    () =>
      computeBadges({
        streak: streakResult.streak,
        points,
        goals,
        quits,
        logs,
        today,
        pickedQuitId,
        pickedHabitId,
      }),
    [streakResult.streak, points, goals, quits, logs, today, pickedQuitId, pickedHabitId],
  );

  const isLoading =
    habitsQuery.isLoading || logsQuery.isLoading || goalsQuery.isLoading || quitsQuery.isLoading;
  const isError =
    habitsQuery.isError || logsQuery.isError || goalsQuery.isError || quitsQuery.isError;

  const ringCircumference = 251.3;
  const ringOffset = ringCircumference * (1 - dayPct / 100);

  return (
    <>
      <PageHeader title={greeting} />

      {isLoading && (
        <Card>
          <div className="text-sm font-semibold text-[var(--mut)]">Loading dashboard...</div>
        </Card>
      )}

      {isError && (
        <Card>
          <div className="text-sm font-bold text-[#C65B55]">
            Could not load dashboard data. Please try again.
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
      )}

      {!isLoading && !isError && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="grid gap-3.5"
          style={{ gridTemplateColumns: wide ? 'repeat(12, minmax(0, 1fr))' : 'minmax(0, 1fr)' }}
        >
          {/* Hero */}
          <section
            style={{
              gridColumn: wide ? 'span 12' : 'auto',
              background: 'linear-gradient(135deg, #0B3328 0%, #176B55 55%, #2A8F70 100%)',
              boxShadow: '0 24px 50px rgba(14, 62, 49, 0.28)',
            }}
            className="relative overflow-hidden rounded-[26px] p-5 min-[900px]:px-[30px] min-[900px]:py-[28px] text-white"
          >
            <div className="relative flex flex-wrap items-center justify-between gap-5">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flame w-[52px] h-[52px] rounded-[18px] bg-[#F2B84B]/20 text-[#FFD37A] flex items-center justify-center">
                    <Flame className="w-[30px] h-[30px]" aria-hidden="true" />
                  </div>
                  <div className="text-[64px] leading-none font-extrabold tracking-[-2px]">
                    {streakUp}
                  </div>
                </div>
                <div className="font-extrabold mt-2">day streak</div>
                <div className="text-[13px] text-[#CDE5DA]">
                  {totalToday === 0
                    ? `No routines scheduled today · ${streakResult.freezesLeftThisMonth} freezes left this month`
                    : leftToday <= 0
                      ? `Target met. Streak is safe · ${streakResult.freezesLeftThisMonth} freezes left this month`
                      : `${leftToday} more to keep your streak · ${streakResult.freezesLeftThisMonth} freezes left this month`}
                </div>
              </div>

              <div
                role="img"
                aria-label={`Today ${dayPct} percent complete`}
                className="relative w-[132px] h-[132px]"
              >
                <svg
                  width="132"
                  height="132"
                  viewBox="0 0 96 96"
                  aria-hidden="true"
                  className="-rotate-90"
                >
                  <defs>
                    <linearGradient id="amber-ring" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#FFE3A3" />
                      <stop offset="1" stopColor="#F29F4B" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    fill="none"
                    stroke="url(#amber-ring)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 0.6s ease-out' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <strong className="text-[28px]">{dayPct}%</strong>
                  <span className="text-[11px] text-[#CDE5DA]">
                    {doneToday} of {totalToday} today
                  </span>
                </div>
              </div>
            </div>

            <div className="relative grid grid-cols-7 gap-1.5 mt-5">
              {last7Days.map((d) => {
                const { label, dayNum } = formatShortDay(d);
                const s = streakResult.dayMap[d];
                const isToday = d === today;
                const met = s?.status === 'met' || s?.status === 'frozen';
                const bg = isToday
                  ? '#FFFFFF'
                  : met
                    ? 'rgba(255,255,255,0.18)'
                    : 'rgba(0,0,0,0.18)';
                const fg = isToday ? '#0E3E31' : '#FFFFFF';
                return (
                  <div
                    key={d}
                    className="rounded-[14px] py-2 text-center"
                    style={{ background: bg, color: fg }}
                  >
                    <div className="text-[11px] font-bold">{label}</div>
                    <div className="text-[16px] font-extrabold">{dayNum}</div>
                  </div>
                );
              })}
            </div>

            <div className="relative mt-[18px]">
              <div className="flex justify-between gap-2.5 text-[12px] font-bold">
                <span>
                  Level {levelInfo.level} · {pointsUp.toLocaleString('en-IN')} points
                </span>
                <span className="text-[#CDE5DA]">
                  {levelInfo.pointsToNext.toLocaleString('en-IN')} to Level {levelInfo.level + 1}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 mt-2 overflow-hidden">
                <div
                  className="shine h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.round(levelInfo.progressPct * grow)}%`,
                    background: 'linear-gradient(90deg, #FFE3A3, #F29F4B)',
                  }}
                />
              </div>
            </div>
          </section>

          {/* Up next */}
          {upNext && (
            <Card
              lift
              style={{
                gridColumn: wide ? 'span 12' : 'auto',
                borderLeft: '5px solid #F2A94B',
              }}
              className="flex flex-wrap items-center gap-3.5"
            >
              {(() => {
                const meta = getRoutineIconMeta(upNext.icon);
                const Icon = meta.Icon;
                return (
                  <div
                    className="w-[52px] h-[52px] rounded-[16px] flex items-center justify-center shrink-0"
                    style={{ background: meta.tint, color: meta.hue }}
                  >
                    <Icon className="w-[26px] h-[26px]" aria-hidden="true" />
                  </div>
                );
              })()}
              <div className="flex-1 min-w-[140px]">
                <div className="text-[11px] font-extrabold text-[var(--mut)]">UP NEXT</div>
                <div className="text-[17px] font-extrabold text-[var(--ink)]">{upNext.name}</div>
                <div className="text-[12px] text-[var(--mut)]">+10 points when you finish</div>
              </div>
              <Button variant="outline" onClick={() => setMissHabitId(upNext.id)}>
                Skip
              </Button>
              <Button
                onClick={() =>
                  logMutation.mutate({ habitId: upNext.id, day: today, status: 'done' })
                }
              >
                Mark done
              </Button>
            </Card>
          )}

          {/* 3 Stat Cards with Sparklines */}
          {(() => {
            const pctDiff = weekStats.curr.pct - weekStats.prev.pct;
            const doneDiff = weekStats.curr.done - weekStats.prev.done;
            const missDiff = weekStats.curr.missed - weekStats.prev.missed;

            const tiles = [
              {
                name: 'This week',
                value: `${weekStats.curr.pct}%`,
                delta: weekStats.hasPrior
                  ? `${pctDiff >= 0 ? '+' : ''}${pctDiff}% vs last week`
                  : 'First week tracking',
                color: !weekStats.hasPrior
                  ? 'var(--mut)'
                  : pctDiff >= 0
                    ? '#2A8F70'
                    : '#C65B55',
                stroke: '#2A8F70',
                spark: buildSparkPath(weekStats.curr.dailyPct, 100),
              },
              {
                name: 'Done this week',
                value: String(weekStats.curr.done),
                delta: weekStats.hasPrior
                  ? `${doneDiff >= 0 ? '+' : ''}${doneDiff} vs last week`
                  : 'Last 7 days',
                color: !weekStats.hasPrior
                  ? 'var(--mut)'
                  : doneDiff >= 0
                    ? '#2A8F70'
                    : '#C65B55',
                stroke: '#E39A2B',
                spark: buildSparkPath(
                  weekStats.curr.dailyDone,
                  Math.max(1, ...weekStats.curr.dailyDone),
                ),
              },
              {
                name: 'Missed this week',
                value: String(weekStats.curr.missed),
                delta: weekStats.hasPrior
                  ? missDiff <= 0
                    ? `${Math.abs(missDiff)} fewer than last week`
                    : `${missDiff} more than last week`
                  : 'Last 7 days',
                color: !weekStats.hasPrior
                  ? 'var(--mut)'
                  : missDiff <= 0
                    ? '#2A8F70'
                    : '#C65B55',
                stroke: '#C65B55',
                spark: buildSparkPath(
                  weekStats.curr.dailyMissed,
                  Math.max(1, ...weekStats.curr.dailyMissed),
                ),
              },
            ];

            return tiles.map((t) => (
              <Card
                key={t.name}
                lift
                style={{ gridColumn: wide ? 'span 4' : 'auto' }}
                className="flex items-end justify-between gap-2.5"
              >
                <div>
                  <div className="text-[12px] text-[var(--mut)] font-bold">{t.name}</div>
                  <div className="text-[30px] font-extrabold leading-[1.2] text-[var(--ink)]">
                    {t.value}
                  </div>
                  <div className="text-[12px] font-extrabold" style={{ color: t.color }}>
                    {t.delta}
                  </div>
                </div>
                <svg width="90" height="40" viewBox="0 0 90 40" fill="none" aria-hidden="true">
                  <path
                    className="draw"
                    d={t.spark}
                    stroke={t.stroke}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Card>
            ));
          })()}

          {/* Today's points */}
          <Card lift style={{ gridColumn: wide ? 'span 12' : 'auto' }}>
            <div className="flex justify-between items-center gap-2 mb-3.5">
              <h2 className="m-0 text-[15px] font-extrabold">Today&apos;s points</h2>
              <span className="text-[11px] font-extrabold text-[var(--mut)] bg-[var(--soft)] rounded-full px-2.5 py-[5px]">
                +{todayBreakdown.earnedToday} today
              </span>
            </div>
            <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-x-6">
              {todayBreakdown.rows.map((r) => (
                <div
                  key={r.label}
                  className="flex justify-between gap-2.5 py-[9px] border-b border-[var(--line)] text-[13px] font-bold"
                >
                  <span>
                    {r.label}
                    <span className="block text-[11px] text-[var(--mut)] font-semibold">
                      {r.detail}
                    </span>
                  </span>
                  <span
                    className="font-extrabold"
                    style={{ color: r.earned ? '#2A8F70' : 'var(--mut)' }}
                  >
                    +{r.points}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Completion Trend (14 days) */}
          <Card lift style={{ gridColumn: wide ? 'span 8' : 'auto' }}>
            <div className="flex justify-between items-center gap-2 mb-3.5">
              <h2 className="m-0 text-[15px] font-extrabold">Completion trend</h2>
              <span className="text-[11px] font-extrabold text-[var(--mut)] bg-[var(--soft)] rounded-full px-2.5 py-[5px]">
                Last 14 days
              </span>
            </div>
            {trend14.hasAny ? (
              <>
                <div className="relative h-[170px]">
                  <svg
                    width="100%"
                    height="100%"
                    viewBox="0 0 280 100"
                    preserveAspectRatio="none"
                    aria-label="Daily completion, last 14 days"
                    role="img"
                  >
                    <defs>
                      <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#2A8F70" stopOpacity="0.4" />
                        <stop offset="1" stopColor="#2A8F70" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 24H280"
                      stroke="#F2A94B"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      vectorEffect="non-scaling-stroke"
                      fill="none"
                    />
                    <path d={trend14.areaD} fill="url(#trend-area)" />
                    <path
                      className="draw"
                      d={trend14.lineD}
                      fill="none"
                      stroke="#2A8F70"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
                <div className="flex justify-between text-[11px] text-[var(--mut)] mt-2">
                  <span>14 days ago</span>
                  <span>Dashed line = 80% target</span>
                  <span>Today</span>
                </div>
              </>
            ) : (
              <div className="py-10 text-center text-[13px] text-[var(--mut)]">
                Log routines to see your 14-day completion trend.
              </div>
            )}
          </Card>

          {/* Consistency (30 days) */}
          <Card lift style={{ gridColumn: wide ? 'span 4' : 'auto' }}>
            <div className="flex justify-between items-center gap-2 mb-3.5">
              <h2 className="m-0 text-[15px] font-extrabold">Consistency</h2>
              <span className="text-[11px] font-extrabold text-[var(--mut)] bg-[var(--soft)] rounded-full px-2.5 py-[5px]">
                30 days
              </span>
            </div>
            {consistency.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[var(--mut)]">
                No active routines yet.{' '}
                <Link to="/today" className="font-bold text-[var(--pri)]">
                  Add one
                </Link>
              </div>
            ) : (
              consistency.map((c) => (
                <div key={c.habit.id} className="mb-[11px] last:mb-0">
                  <div className="flex justify-between text-[12px] font-bold">
                    <span className="truncate pr-2">{c.habit.name}</span>
                    <span className="text-[var(--mut)]">{c.pct}%</span>
                  </div>
                  <div className="h-[7px] rounded-full bg-[var(--sage)] mt-[5px] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${c.pct}%`, background: c.meta.hue }}
                    />
                  </div>
                </div>
              ))
            )}
          </Card>

          {/* 12-week heatmap */}
          <Card lift style={{ gridColumn: wide ? 'span 8' : 'auto' }}>
            <h2 className="m-0 mb-3.5 text-[15px] font-extrabold">12 week heatmap</h2>
            <div
              role="img"
              aria-label="Daily completion for the last 12 weeks"
              className="grid grid-flow-col gap-1"
              style={{
                gridTemplateRows: 'repeat(7, 16px)',
                gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
              }}
            >
              {heatmap.map((cell) => (
                <div
                  key={cell.date}
                  title={cell.title}
                  className="rounded-[5px] transition-transform duration-150 hover:scale-125"
                  style={{ background: cell.color }}
                />
              ))}
            </div>
            <div className="text-[12px] text-[var(--mut)] mt-3">
              Darker means more routines done.
            </div>
          </Card>

          {/* Month calendar */}
          <Card lift style={{ gridColumn: wide ? 'span 4' : 'auto' }}>
            <div className="flex justify-between items-center gap-2 mb-3.5">
              <h2 className="m-0 text-[15px] font-extrabold">{calendarMonth.title}</h2>
              <div className="flex">
                <button
                  type="button"
                  onClick={() => setMonthOffset((m) => m - 1)}
                  aria-label="Previous month"
                  className="w-10 h-10 border-0 bg-transparent text-[var(--mut)] text-xl cursor-pointer"
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  onClick={() => setMonthOffset((m) => Math.min(0, m + 1))}
                  aria-label="Next month"
                  disabled={monthOffset >= 0}
                  className="w-10 h-10 border-0 bg-transparent text-[var(--mut)] text-xl cursor-pointer disabled:opacity-40"
                >
                  &rsaquo;
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-[5px]">
              {calendarMonth.days.map((d) => (
                <div
                  key={d.date}
                  className="h-7 rounded-[9px] text-[11px] font-bold flex items-center justify-center"
                  style={{ background: d.bg, color: d.fg }}
                >
                  {d.num}
                </div>
              ))}
            </div>
          </Card>

          {/* Goals summary */}
          <Card lift style={{ gridColumn: wide ? 'span 4' : 'auto' }}>
            <h2 className="m-0 mb-3.5 text-[15px] font-extrabold">Goals</h2>
            {goals.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[var(--mut)]">
                No goals yet.{' '}
                <Link to="/goals" className="font-bold text-[var(--pri)]">
                  Create a goal
                </Link>
              </div>
            ) : (
              goals.slice(0, 4).map((g) => {
                const p = computeGoalProgress(g, today);
                const c =
                  p.status === 'Behind' || p.status === 'Overdue'
                    ? '#C65B55'
                    : p.status === 'Open goal'
                      ? 'var(--pri)'
                      : '#2A8F70';
                return (
                  <div key={g.id} className="flex items-center gap-3 py-2">
                    <div
                      className="w-11 h-11 flex-none rounded-full flex items-center justify-center"
                      style={{
                        background: `conic-gradient(var(--pri) ${p.pct * 3.6}deg, var(--sage) 0)`,
                      }}
                    >
                      <div className="w-[34px] h-[34px] rounded-full bg-[var(--card)] text-[11px] font-extrabold flex items-center justify-center">
                        {p.pct}%
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-extrabold truncate">{g.name}</div>
                      <div className="text-[12px] font-bold" style={{ color: c }}>
                        {p.status}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </Card>

          {/* Why you miss */}
          <Card lift style={{ gridColumn: wide ? 'span 4' : 'auto' }}>
            <h2 className="m-0 mb-3.5 text-[15px] font-extrabold">Why you miss</h2>
            {whyMiss.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[var(--mut)]">
                No missed routines in the last 30 days.
              </div>
            ) : (
              whyMiss.map((r) => (
                <div
                  key={r.reason}
                  className="flex items-center gap-2.5 mb-2.5 last:mb-0 text-[12px] font-bold"
                >
                  <span className="w-[78px] truncate">{r.reason}</span>
                  <div className="flex-1 h-3.5 rounded-[6px] bg-[var(--sage)] overflow-hidden">
                    <div
                      className="h-full rounded-[6px]"
                      style={{
                        width: `${r.widthPct}%`,
                        background: 'linear-gradient(90deg, #E58A6F, #C65B55)',
                      }}
                    />
                  </div>
                  <span className="w-5 text-right">{r.count}</span>
                </div>
              ))
            )}
          </Card>

          {/* Quit habits summary */}
          <Card lift style={{ gridColumn: wide ? 'span 4' : 'auto' }}>
            <h2 className="m-0 mb-3.5 text-[15px] font-extrabold">Quit habits</h2>
            {quits.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[var(--mut)]">
                No quit habits yet.{' '}
                <Link to="/quit" className="font-bold text-[var(--pri)]">
                  Add one
                </Link>
              </div>
            ) : (
              quits.slice(0, 4).map((q) => {
                const s = computeQuitStats(q, today);
                return (
                  <div key={q.id} className="mb-3 last:mb-0">
                    <div className="flex justify-between text-[13px] font-extrabold">
                      <span className="truncate pr-2">{q.name}</span>
                      <span className="text-[var(--pri)]">{s.daysClean} days</span>
                    </div>
                    <div className="h-[7px] rounded-full bg-[var(--sage)] mt-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--pri)]"
                        style={{ width: `${s.progressPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </Card>

          {/* Badges */}
          <Card lift style={{ gridColumn: wide ? 'span 12' : 'auto' }}>
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3.5">
              <h2 className="m-0 text-[15px] font-extrabold">Badges</h2>
              <div className="flex flex-wrap gap-2 text-[11px]">
                {quits.length > 0 && (
                  <label className="flex items-center gap-1.5 text-[var(--mut)] font-bold">
                    <span>5D habit:</span>
                    <select
                      value={pickedQuitId ?? quits[0]?.id ?? ''}
                      onChange={(e) => {
                        setPickedQuitId(e.target.value);
                        writePref('daily.badgeQuitId', e.target.value);
                      }}
                      className="rounded-[8px] border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] px-2 py-1 text-[11px] font-bold"
                    >
                      {quits.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {habits.length > 0 && (
                  <label className="flex items-center gap-1.5 text-[var(--mut)] font-bold">
                    <span>50x routine:</span>
                    <select
                      value={pickedHabitId ?? ''}
                      onChange={(e) => {
                        setPickedHabitId(e.target.value || null);
                        writePref('daily.badgeHabitId', e.target.value);
                      }}
                      className="rounded-[8px] border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] px-2 py-1 text-[11px] font-bold"
                    >
                      <option value="">Pick routine</option>
                      {habits.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>

            <div
              className="grid gap-3.5"
              style={{
                gridTemplateColumns: wide
                  ? 'repeat(6, minmax(0, 1fr))'
                  : 'repeat(3, minmax(0, 1fr))',
              }}
            >
              {badges.map((b) => (
                <div key={b.id} className="flex flex-col items-center gap-1.5 text-center">
                  <div
                    className={[
                      b.earned ? 'shine' : '',
                      'w-[62px] h-[68px] flex items-center justify-center font-extrabold',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
                      background: b.earned
                        ? 'linear-gradient(145deg, #FFD37A, #D98A2B)'
                        : 'var(--sage)',
                      color: b.earned ? '#3A2503' : 'var(--mut)',
                    }}
                  >
                    {b.mark}
                  </div>
                  <div className="text-[12px] font-extrabold text-[var(--ink)]">{b.name}</div>
                  <div className="text-[11px] text-[var(--mut)]">{b.hint}</div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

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
    </>
  );
}
