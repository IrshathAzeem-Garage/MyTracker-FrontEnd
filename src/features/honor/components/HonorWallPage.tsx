import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { addDays, getAppDay, getWeekday, parseYmdUtc } from '../../../domain/day';
import { computeGoalProgress } from '../../../domain/goals';
import {
  buildHonorMedals,
  buildMonthSeals,
  computeComebackInfo,
  computeRankInfo,
  countGoldDays,
  getUpNextMedals,
  RANK_TIERS,
  type DaySeal,
  type MedalCategory,
} from '../../../domain/honor';
import { computeQuitStats } from '../../../domain/quit';
import { computeStreakAndHistory } from '../../../domain/streak';
import { useGoals } from '../../goals/hooks';
import { useQuits } from '../../quit/hooks';
import { useHabitLogs, useHabits } from '../../routines/hooks';
import { useSyncEarnedMedals } from '../hooks';
import { MedalArtwork } from './MedalArtwork';
import { UnlockCelebrationModal } from './UnlockCelebrationModal';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const CATEGORY_META: Record<MedalCategory, { title: string; subtitle: string }> = {
  discipline: {
    title: 'Discipline',
    subtitle: 'Daily routines, 80% or more in a row',
  },
  achiever: {
    title: 'Achiever',
    subtitle: 'Goals and sub tasks',
  },
  freedom: {
    title: 'Freedom',
    subtitle: 'Things you said no to',
  },
};

function formatShortEarnedDate(ymd: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parseYmdUtc(ymd));
}

function formatMonthTitle(year: number, monthIndex0: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex0, 1)));
}

function sealCircleClass(seal: DaySeal, isToday: boolean): string {
  const base =
    'w-9 h-9 min-[900px]:w-10 min-[900px]:h-10 mx-auto rounded-full flex items-center justify-center font-ui text-xs font-bold transition-colors';
  const todayRing = isToday
    ? 'ring-2 ring-focus-gold ring-offset-2 ring-offset-ivory'
    : '';

  switch (seal) {
    case 'gold':
      return `${base} bg-pale-champagne border-2 border-gold text-forest ${todayRing}`;
    case 'silver':
      return `${base} bg-forest border border-forest text-ivory ${todayRing}`;
    case 'bronze':
      return `${base} bg-heatmap-1 border border-olive/35 text-forest ${todayRing}`;
    case 'missed':
      return `${base} bg-transparent border border-dashed border-forest-muted/55 text-forest-muted ${todayRing}`;
    case 'frozen':
      return `${base} bg-sage border border-olive/45 text-forest ${todayRing}`;
    default:
      return `${base} bg-light-sage text-forest-soft ${todayRing}`;
  }
}

export function HonorWallPage() {
  const reducedMotion = Boolean(useReducedMotion());
  const today = getAppDay();
  const [todayYear, todayMonth1] = today.split('-').map(Number);

  const [viewMonth, setViewMonth] = useState<{ year: number; monthIndex0: number }>(() => ({
    year: todayYear ?? 2026,
    monthIndex0: (todayMonth1 ?? 1) - 1,
  }));

  const habitsQuery = useHabits();
  const logsQuery = useHabitLogs();
  const goalsQuery = useGoals();
  const quitsQuery = useQuits();

  const habits = habitsQuery.data ?? [];
  const logs = logsQuery.data ?? [];
  const goals = goalsQuery.data ?? [];
  const quits = quitsQuery.data ?? [];

  const streakResult = useMemo(
    () => computeStreakAndHistory(habits, logs, today),
    [habits, logs, today],
  );

  const slipDays = useMemo(() => {
    const set = new Set<string>();
    for (const q of quits) {
      for (const s of q.slips) {
        set.add(s.slip_date);
      }
    }
    return set;
  }, [quits]);

  const totalGoldDays = useMemo(
    () => countGoldDays(streakResult.dayMap, today, slipDays),
    [streakResult.dayMap, today, slipDays],
  );

  const currentMonthPrefix = `${viewMonth.year}-${String(viewMonth.monthIndex0 + 1).padStart(2, '0')}`;
  const goldDaysThisMonth = useMemo(
    () => countGoldDays(streakResult.dayMap, today, slipDays, today.slice(0, 7)),
    [streakResult.dayMap, today, slipDays],
  );

  const goalsAchieved = useMemo(
    () =>
      goals.filter(
        (g) => g.milestones.length > 0 && computeGoalProgress(g, today).pct === 100,
      ).length,
    [goals, today],
  );

  const topQuitStat = useMemo(() => {
    if (quits.length === 0) return { days: 0, name: null as string | null };
    let best = { days: -1, name: null as string | null };
    for (const q of quits) {
      const stats = computeQuitStats(q, today);
      if (stats.daysClean > best.days) {
        best = { days: stats.daysClean, name: q.name };
      }
    }
    return best.days >= 0 ? best : { days: 0, name: null };
  }, [quits, today]);

  const monthSeals = useMemo(
    () =>
      buildMonthSeals(
        viewMonth.year,
        viewMonth.monthIndex0,
        today,
        streakResult.dayMap,
        slipDays,
      ),
    [viewMonth.year, viewMonth.monthIndex0, today, streakResult.dayMap, slipDays],
  );

  const leadingBlanks = useMemo(() => {
    const firstDay = `${currentMonthPrefix}-01`;
    return getWeekday(firstDay) - 1;
  }, [currentMonthPrefix]);

  const comebackInfo = useMemo(
    () => computeComebackInfo(streakResult.dayMap, today, slipDays),
    [streakResult.dayMap, today, slipDays],
  );

  const coreReady =
    habitsQuery.isSuccess &&
    logsQuery.isSuccess &&
    goalsQuery.isSuccess &&
    quitsQuery.isSuccess;

  const { medalsQuery, currentUnlock, dismissCurrentUnlock } = useSyncEarnedMedals({
    medals: buildHonorMedals({
      streakResult,
      goals,
      quits,
      today,
      savedMedals: [],
    }),
    totalGoldDays,
    today,
    ready: coreReady,
  });

  const savedMedals = medalsQuery.data ?? [];
  const rankInfo = useMemo(
    () => computeRankInfo(totalGoldDays, savedMedals),
    [totalGoldDays, savedMedals],
  );

  const allMedals = useMemo(
    () =>
      buildHonorMedals({
        streakResult,
        goals,
        quits,
        today,
        savedMedals,
      }),
    [streakResult, goals, quits, today, savedMedals],
  );

  const upNextMedals = useMemo(() => getUpNextMedals(allMedals, 3), [allMedals]);

  const isLoading =
    habitsQuery.isLoading ||
    logsQuery.isLoading ||
    goalsQuery.isLoading ||
    quitsQuery.isLoading ||
    medalsQuery.isLoading;

  const isError =
    habitsQuery.isError ||
    logsQuery.isError ||
    goalsQuery.isError ||
    quitsQuery.isError ||
    medalsQuery.isError;

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const dt = new Date(Date.UTC(prev.year, prev.monthIndex0 + delta, 1));
      return { year: dt.getUTCFullYear(), monthIndex0: dt.getUTCMonth() };
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-[18px] min-w-0">
        <div className="h-[190px] rounded-[28px] bg-forest/20 animate-pulse" />
        <div className="grid grid-cols-2 min-[900px]:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-24 rounded-[28px] bg-ivory/70 animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-[28px] bg-ivory/70 animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <div className="text-sm font-bold text-miss">
          Could not load your Honor Wall. Please try again.
        </div>
        <Button
          variant="outline"
          className="mt-3"
          onClick={() => {
            habitsQuery.refetch();
            logsQuery.refetch();
            goalsQuery.refetch();
            quitsQuery.refetch();
            medalsQuery.refetch();
          }}
        >
          Retry
        </Button>
      </Card>
    );
  }

  const monthTitle = formatMonthTitle(viewMonth.year, viewMonth.monthIndex0);

  return (
    <div className="flex flex-col gap-[18px] min-w-0">
      {/* 1. Rank Card */}
      <section
        aria-label="Your rank"
        className="rounded-[28px] p-5 min-[900px]:p-7 bg-forest text-ivory shadow-[0_14px_34px_rgba(52,67,51,0.18)]"
      >
        <div className="flex flex-col min-[900px]:flex-row items-center gap-5 min-[900px]:gap-7 text-center min-[900px]:text-left">
          <div className="w-[104px] h-[104px] min-[900px]:w-[120px] min-[900px]:h-[120px] rounded-full bg-ivory border-[5px] border-gold flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/locked-in-icon-nobg.svg"
              alt="Locked In rank character"
              className="w-[88px] h-[88px] min-[900px]:w-[104px] min-[900px]:h-[104px] object-contain"
            />
          </div>

          <div className="flex-1 min-w-0 w-full">
            <div className="hidden min-[900px]:block font-ui text-[11px] font-extrabold tracking-[0.16em] uppercase text-champagne/85">
              YOUR RANK
            </div>
            <h1 className="m-0 mt-0.5 font-serif text-[36px] min-[900px]:text-[44px] leading-none text-ivory">
              {rankInfo.currentRank.name}
            </h1>
            <p className="m-0 mt-2 text-sm text-ivory/85">
              {rankInfo.nextRank
                ? `A gold day = all routines done and no slip · ${rankInfo.daysToNext} more gold ${
                    rankInfo.daysToNext === 1 ? 'day' : 'days'
                  } to reach ${rankInfo.nextRank.name}.`
                : 'A gold day = all routines done and no slip · Highest rank achieved.'}
            </p>

            <div className="h-2.5 rounded-full bg-ivory/15 mt-3.5 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-champagne"
                style={{ width: `${rankInfo.progressPct}%`, transformOrigin: 'left' }}
                initial={reducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut' }}
              />
            </div>

            <div className="hidden min-[900px]:flex flex-wrap items-center gap-2 mt-3.5">
              {RANK_TIERS.map((tier) => {
                const active = tier.name === rankInfo.currentRank.name;
                return (
                  <span
                    key={tier.name}
                    className={[
                      'px-3 py-1 rounded-full font-ui text-xs font-bold border',
                      active
                        ? 'bg-champagne text-forest border-champagne'
                        : 'bg-transparent text-ivory/80 border-ivory/25',
                    ].join(' ')}
                  >
                    {tier.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Stats Row */}
      <div className="grid grid-cols-2 min-[900px]:grid-cols-4 gap-3.5">
        <Card lift reveal={false}>
          <div className="font-serif text-[32px] leading-none text-forest">
            {goldDaysThisMonth}
          </div>
          <div className="font-ui text-xs font-bold text-forest-muted mt-1.5">
            Gold days this month
          </div>
        </Card>

        <Card lift reveal={false}>
          <div className="font-serif text-[32px] leading-none text-forest">
            {streakResult.streak}
          </div>
          <div className="font-ui text-xs font-bold text-forest-muted mt-1.5">
            Current routine streak
          </div>
        </Card>

        <Card lift reveal={false}>
          <div className="font-serif text-[32px] leading-none text-forest">
            {goalsAchieved}
          </div>
          <div className="font-ui text-xs font-bold text-forest-muted mt-1.5">
            Goals achieved
          </div>
        </Card>

        <Card lift reveal={false}>
          <div className="font-serif text-[32px] leading-none text-forest">
            {topQuitStat.days}
          </div>
          <div className="font-ui text-xs font-bold text-forest-muted mt-1.5 truncate">
            {topQuitStat.name ? `Clean days, ${topQuitStat.name}` : 'Current clean days'}
          </div>
        </Card>
      </div>

      {/* 3 & 4 & 5. Monthly Seal Calendar + Up Next & Comeback Seal */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-[1.45fr_1fr] gap-[18px] items-stretch">
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 font-serif text-[26px] text-forest">
                {monthTitle} seals
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="w-11 h-11 rounded-full border border-border bg-light-sage text-forest flex items-center justify-center cursor-pointer hover:bg-sage transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="w-11 h-11 rounded-full border border-border bg-light-sage text-forest flex items-center justify-center cursor-pointer hover:bg-sage transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-y-2 gap-x-1 mt-4 text-center">
              {WEEKDAY_LABELS.map((w) => (
                <div
                  key={w}
                  className="font-ui text-[11px] font-bold text-forest-muted pb-1"
                >
                  {w}
                </div>
              ))}
              {Array.from({ length: leadingBlanks }, (_, i) => (
                <div key={`blank-${i}`} />
              ))}
              {monthSeals.map((day) => (
                <div key={day.date} className="py-0.5">
                  <div
                    className={sealCircleClass(day.seal, day.isToday)}
                    title={`${day.date}: ${day.seal}`}
                  >
                    {day.dayNumber}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 pt-3 border-t border-border/70 font-ui text-[11px] font-bold text-forest-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-pale-champagne border-2 border-gold inline-block" />
              Gold: all done, clean
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-forest inline-block" />
              Silver: 100%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-heatmap-1 inline-block" />
              Bronze: 80%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full border border-dashed border-forest-muted inline-block" />
              Missed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-sage border border-olive/45 inline-block" />
              Frozen
            </span>
          </div>
        </Card>

        {/* Up next + Comeback Seal */}
        <section
          aria-label="Up next medals"
          className="rounded-[28px] p-5 bg-pale-champagne border border-champagne-border shadow-[0_12px_32px_rgba(52,67,51,0.06)] flex flex-col justify-between gap-4"
        >
          <div>
            <h2 className="m-0 font-serif text-[26px] text-forest">Up next</h2>

            {upNextMedals.length === 0 ? (
              <div className="mt-3 rounded-[20px] bg-ivory p-4 text-sm font-semibold text-forest-body">
                Every medal on the wall has been earned.
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                {upNextMedals.map((medal) => (
                  <div
                    key={medal.id}
                    className="rounded-[18px] bg-ivory p-3.5 border border-border/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-ui text-sm font-extrabold text-forest">
                        {medal.name}
                      </span>
                      <span className="font-ui text-xs font-bold text-forest-muted">
                        {medal.remainingLabel}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-light-sage mt-2 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-olive"
                        style={{
                          width: `${Math.max(4, Math.round(medal.progressRatio * 100))}%`,
                          transformOrigin: 'left',
                        }}
                        initial={reducedMotion ? false : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={
                          reducedMotion ? { duration: 0 } : { duration: 0.5, ease: 'easeOut' }
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[20px] bg-forest text-ivory p-4">
            <div className="font-ui text-[11px] font-extrabold tracking-[0.14em] uppercase text-champagne">
              COMEBACK SEAL
            </div>
            <p className="m-0 mt-1.5 text-xs leading-relaxed text-ivory/90">
              {comebackInfo.earnedToday
                ? `Comeback earned today! You bounced back after a missed day (${comebackInfo.count} total).`
                : comebackInfo.readyToday
                  ? 'Missed yesterday? Finish today and earn it. One bad day is not the end.'
                  : `Meet 80% on the day after a missed day to earn a comeback seal (${comebackInfo.count} earned).`}
            </p>
          </div>
        </section>
      </div>

      {/* 6. Medal Sections */}
      {(['discipline', 'achiever', 'freedom'] as const).map((cat) => {
        const meta = CATEGORY_META[cat];
        const items = allMedals.filter((m) => m.category === cat);

        return (
          <Card key={cat}>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="m-0 font-serif text-[26px] text-forest">{meta.title}</h2>
              <span className="text-xs font-semibold text-forest-muted">
                {meta.subtitle}
              </span>
            </div>

            <div className="grid grid-cols-2 min-[900px]:grid-cols-4 gap-3.5 mt-4">
              {items.map((medal) => (
                <div
                  key={medal.id}
                  className={[
                    'rounded-[22px] p-4 flex flex-col items-center text-center border transition-colors',
                    medal.earned
                      ? 'bg-pale-champagne border-champagne-border'
                      : 'bg-light-sage border-border',
                  ].join(' ')}
                >
                  <MedalArtwork
                    category={medal.category}
                    earned={medal.earned}
                    size={62}
                  />
                  <div className="mt-2.5 font-ui text-sm font-extrabold text-forest">
                    {medal.name}
                  </div>
                  <div className="mt-0.5 text-xs text-forest-muted">{medal.subtitle}</div>
                  <div
                    className={[
                      'mt-2.5 px-3 py-1 rounded-full font-ui text-[11px] font-bold',
                      medal.earned
                        ? 'bg-ivory text-forest'
                        : 'bg-ivory/80 text-forest-muted',
                    ].join(' ')}
                  >
                    {medal.earned
                      ? medal.earnedOn
                        ? `Earned ${formatShortEarnedDate(medal.earnedOn)}`
                        : 'Earned'
                      : medal.progressLabel}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      })}

      <UnlockCelebrationModal
        medal={currentUnlock}
        onDismiss={dismissCurrentUnlock}
      />
    </div>
  );
}

// Keep unused import guard clean
void addDays;
